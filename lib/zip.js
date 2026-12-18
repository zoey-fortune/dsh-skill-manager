import { inflateRawSync } from 'node:zlib'

export const MAX_IMPORT_FILES = 1000
export const MAX_IMPORT_FILE_BYTES = 32 * 1024 * 1024
export const MAX_IMPORT_TOTAL_BYTES = 32 * 1024 * 1024

const EOCD_SIGNATURE = 0x06054b50
const CENTRAL_SIGNATURE = 0x02014b50
const LOCAL_SIGNATURE = 0x04034b50
const ZIP64_LIMIT_16 = 0xffff
const ZIP64_LIMIT_32 = 0xffffffff

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) c = (c & 1) !== 0 ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1)
    table[n] = c >>> 0
  }
  return table
})()

function crc32(data) {
  let c = 0xffffffff
  for (let i = 0; i < data.length; i += 1) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

export class ZipError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'ZipError'
    this.code = code
  }
}

function decodeZipName(bytes, utf8Flag) {
  if (utf8Flag) {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    } catch {
      throw new ZipError('INVALID_NAME', 'ZIP 中的文件名不是有效的 UTF-8 文本')
    }
  }
  // Many Windows archives still omit the UTF-8 flag. Prefer UTF-8 when it is
  // valid, then try the Chinese Windows ANSI code page (GB18030 is a superset
  // of GBK/CP936), before falling back to a byte-preserving decoding.
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    // Try the common Chinese Windows encoding below.
  }
  try {
    return new TextDecoder('gb18030', { fatal: true }).decode(bytes)
  } catch {
    return Buffer.from(bytes).toString('latin1')
  }
}

/**
 * Convert a path found in an archive or a browser folder upload into a safe,
 * slash-separated relative path. Traversal and absolute paths are refused.
 * @param {string} raw - the path emitted by the archive or browser.
 * @returns {string} the normalized path, or an empty string for a root entry.
 */
export function sanitizeImportPath(raw) {
  if (typeof raw !== 'string') throw new ZipError('INVALID_PATH', '文件路径无效')
  const replaced = raw.replace(/\\/g, '/')
  if (replaced.includes('\0')) throw new ZipError('INVALID_PATH', '文件路径包含无效字符')
  if (replaced.startsWith('/') || /^[A-Za-z]:/.test(replaced)) {
    throw new ZipError('INVALID_PATH', `不支持绝对路径：${raw}`)
  }
  const parts = []
  for (const part of replaced.split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..') throw new ZipError('INVALID_PATH', `文件路径不能包含 ..：${raw}`)
    parts.push(part)
  }
  return parts.join('/')
}

export function isIgnoredImportPath(path) {
  if (path === '') return true
  const parts = path.split('/')
  if (parts.includes('__MACOSX')) return true
  const name = parts[parts.length - 1]
  return name === '.DS_Store' || name === 'Thumbs.db' || name === 'desktop.ini'
}

function findEndOfCentralDirectory(buffer) {
  if (buffer.length < 22) throw new ZipError('INVALID_ZIP', '不是有效的 ZIP 文件（文件过短）')
  const lowest = Math.max(0, buffer.length - 22 - 0xffff)
  for (let offset = buffer.length - 22; offset >= lowest; offset -= 1) {
    if (buffer.readUInt32LE(offset) !== EOCD_SIGNATURE) continue
    const commentLength = buffer.readUInt16LE(offset + 20)
    if (offset + 22 + commentLength <= buffer.length) return offset
  }
  throw new ZipError('INVALID_ZIP', '不是有效的 ZIP 文件（找不到中央目录）')
}

/**
 * Read every regular file from a classic (non-ZIP64) ZIP archive. Directory
 * entries and OS metadata files are skipped, symlinks and traversal paths are
 * refused, and both compressed and expanded sizes are bounded.
 * @param {Buffer} buffer - the complete ZIP bytes.
 * @returns {Array<{ path: string, data: Buffer }>} normalized file entries.
 */
export function readZip(buffer) {
  if (!Buffer.isBuffer(buffer)) buffer = Buffer.from(buffer)
  const eocd = findEndOfCentralDirectory(buffer)
  const diskNumber = buffer.readUInt16LE(eocd + 4)
  const centralDisk = buffer.readUInt16LE(eocd + 6)
  const entriesOnDisk = buffer.readUInt16LE(eocd + 8)
  const totalEntries = buffer.readUInt16LE(eocd + 10)
  const centralSize = buffer.readUInt32LE(eocd + 12)
  const centralOffset = buffer.readUInt32LE(eocd + 16)

  if (totalEntries === ZIP64_LIMIT_16 || entriesOnDisk === ZIP64_LIMIT_16 || centralSize === ZIP64_LIMIT_32 || centralOffset === ZIP64_LIMIT_32) {
    throw new ZipError('ZIP64_UNSUPPORTED', '暂不支持 ZIP64 格式，请用普通 ZIP 重新压缩')
  }
  if (diskNumber !== 0 || centralDisk !== 0 || entriesOnDisk !== totalEntries) {
    throw new ZipError('MULTI_DISK_UNSUPPORTED', '暂不支持分卷 ZIP')
  }
  if (totalEntries > MAX_IMPORT_FILES) {
    throw new ZipError('TOO_MANY_FILES', `压缩包内文件过多（最多 ${MAX_IMPORT_FILES} 个）`)
  }
  if (centralOffset + centralSize > buffer.length) {
    throw new ZipError('INVALID_ZIP', 'ZIP 的中央目录超出文件范围')
  }

  const files = []
  const seen = new Set()
  let cursor = centralOffset
  let totalBytes = 0
  const centralEnd = centralOffset + centralSize

  for (let index = 0; index < totalEntries; index += 1) {
    if (cursor + 46 > centralEnd) throw new ZipError('INVALID_ZIP', 'ZIP 中央目录已截断')
    if (buffer.readUInt32LE(cursor) !== CENTRAL_SIGNATURE) {
      throw new ZipError('INVALID_ZIP', 'ZIP 中央目录条目标记无效')
    }
    const flags = buffer.readUInt16LE(cursor + 8)
    const method = buffer.readUInt16LE(cursor + 10)
    const diskStart = buffer.readUInt16LE(cursor + 34)
    const uncompressedSize = buffer.readUInt32LE(cursor + 24)
    const compressedSize = buffer.readUInt32LE(cursor + 20)
    const expectedCrc = buffer.readUInt32LE(cursor + 16)
    const nameLength = buffer.readUInt16LE(cursor + 28)
    const extraLength = buffer.readUInt16LE(cursor + 30)
    const commentLength = buffer.readUInt16LE(cursor + 32)
    const localOffset = buffer.readUInt32LE(cursor + 42)
    const externalAttributes = buffer.readUInt32LE(cursor + 38)
    const nameStart = cursor + 46
    const next = nameStart + nameLength + extraLength + commentLength
    if (next > centralEnd) throw new ZipError('INVALID_ZIP', 'ZIP 中央目录条目已截断')
    const rawName = buffer.subarray(nameStart, nameStart + nameLength)
    cursor = next

    if ((flags & 0x1) !== 0) throw new ZipError('ENCRYPTED_ZIP', '不支持带密码的 ZIP 文件')
    if (uncompressedSize === ZIP64_LIMIT_32 || compressedSize === ZIP64_LIMIT_32) {
      throw new ZipError('ZIP64_UNSUPPORTED', '暂不支持 ZIP64 格式，请用普通 ZIP 重新压缩')
    }
    if (diskStart !== 0) throw new ZipError('MULTI_DISK_UNSUPPORTED', '暂不支持分卷 ZIP')
    if (method !== 0 && method !== 8) {
      throw new ZipError('UNSUPPORTED_COMPRESSION', `ZIP 使用了不支持的压缩方式（method ${method}），请用 Deflate 或 Store 重新压缩`)
    }

    const unixMode = (externalAttributes >>> 16) & 0xffff
    if ((unixMode & 0xf000) === 0xa000) {
      throw new ZipError('SYMLINK_UNSUPPORTED', 'ZIP 中包含符号链接，无法导入')
    }

    const decodedName = decodeZipName(rawName, (flags & 0x800) !== 0)
    if (decodedName.endsWith('/')) continue // directory entry
    const safePath = sanitizeImportPath(decodedName)
    if (safePath === '' || isIgnoredImportPath(safePath)) continue
    if (seen.has(safePath)) throw new ZipError('DUPLICATE_ENTRY', `ZIP 中有重名文件：${safePath}`)
    seen.add(safePath)

    if (uncompressedSize > MAX_IMPORT_FILE_BYTES) {
      throw new ZipError('FILE_TOO_LARGE', `文件“${safePath}”超过单个文件大小上限`)
    }
    totalBytes += uncompressedSize
    if (totalBytes > MAX_IMPORT_TOTAL_BYTES) {
      throw new ZipError('IMPORT_TOO_LARGE', '压缩包解压后的总大小超过 32 MB 上限')
    }
    if (localOffset + 30 > buffer.length || buffer.readUInt32LE(localOffset) !== LOCAL_SIGNATURE) {
      throw new ZipError('INVALID_ZIP', `ZIP 条目“${safePath}”的本地文件头无效`)
    }
    const localNameLength = buffer.readUInt16LE(localOffset + 26)
    const localExtraLength = buffer.readUInt16LE(localOffset + 28)
    const dataStart = localOffset + 30 + localNameLength + localExtraLength
    const dataEnd = dataStart + compressedSize
    if (dataEnd > buffer.length) throw new ZipError('INVALID_ZIP', `ZIP 条目“${safePath}”的数据超出文件范围`)
    const compressed = buffer.subarray(dataStart, dataEnd)
    let data
    try {
      data = method === 0 ? Buffer.from(compressed) : inflateRawSync(compressed)
    } catch {
      throw new ZipError('INVALID_ZIP', `无法解压 ZIP 条目“${safePath}”`)
    }
    if (data.length !== uncompressedSize) {
      throw new ZipError('INVALID_ZIP', `ZIP 条目“${safePath}”的大小与目录记录不一致`)
    }
    if (crc32(data) !== expectedCrc) {
      throw new ZipError('INVALID_ZIP', `ZIP 条目“${safePath}”的校验和不匹配，文件可能已损坏`)
    }
    files.push({ path: safePath, data })
  }

  if (files.length === 0) throw new ZipError('EMPTY_ZIP', 'ZIP 中没有可导入的文件')
  return files
}
