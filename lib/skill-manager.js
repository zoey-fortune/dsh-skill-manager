import { randomBytes } from 'node:crypto'
import { homedir } from 'node:os'
import { dirname, join, resolve, sep } from 'node:path'
import { lstat, mkdir, readFile, readdir, rename, rm, rmdir, stat, writeFile } from 'node:fs/promises'
import { isSkillName, parseSkillDefinition } from './frontmatter.js'
import {
  isIgnoredImportPath,
  MAX_IMPORT_FILES,
  MAX_IMPORT_FILE_BYTES,
  MAX_IMPORT_TOTAL_BYTES,
  readZip,
  sanitizeImportPath,
} from './zip.js'

export const MANAGED_PROVIDER = 'dsh-skill-manager'
export const MANAGED_SOURCE = 'user-dsh'
export const MANAGED_RANK = 400
export const DISABLED_DIR_NAME = '.dsh-skill-manager-disabled'

/**
 * An operation error whose message is safe to show in the management UI.
 */
export class SkillManagerError extends Error {
  constructor(code, message, status = 400) {
    super(message)
    this.name = 'SkillManagerError'
    this.code = code
    this.status = status
  }
}

function expandHome(input) {
  if (input === '~') return homedir()
  if (input.startsWith('~/') || input.startsWith('~\\')) return join(homedir(), input.slice(2))
  return input
}

function resolveDshHome(env = process.env) {
  const configured = typeof env.DSH_HOME === 'string' ? env.DSH_HOME.trim() : ''
  return configured !== '' ? resolve(expandHome(configured)) : join(homedir(), '.dsh')
}

/** DSH's standard user skills root: `~/.dsh/skills` unless `DSH_HOME` is set. */
export function resolveUserSkillsDir(env = process.env) {
  return join(resolveDshHome(env), 'skills')
}

/**
 * Legacy per-plugin data directory. It is only used to migrate skills from
 * older versions of this plugin and to clean up their old state file.
 */
export function resolveDefaultDataDir(env = process.env) {
  return join(resolveDshHome(env), 'data', 'dsh-skill-manager')
}

function decodeBase64(value, label) {
  if (typeof value !== 'string') throw new SkillManagerError('invalid_request', `${label} 的数据无效`)
  const compact = value.trim()
  if (compact.length === 0) return Buffer.alloc(0)
  if (compact.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(compact)) {
    throw new SkillManagerError('invalid_request', `${label} 不是有效的 Base64 数据`)
  }
  return Buffer.from(compact, 'base64')
}

function decodeUtf8(data, label) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(data)
  } catch {
    throw new SkillManagerError('invalid_skill', `${label} 不是有效的 UTF-8 文本文件`)
  }
}

function describeError(error) {
  return error instanceof Error ? error.message : String(error)
}

function validateEntryList(entries) {
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new SkillManagerError('invalid_import', '没有收到要导入的文件')
  }
  const paths = new Set()
  const lowerPaths = new Set()
  const files = []
  let total = 0
  for (const entry of entries) {
    if (typeof entry !== 'object' || entry === null || typeof entry.path !== 'string' || !Buffer.isBuffer(entry.data)) {
      throw new SkillManagerError('invalid_import', '导入数据格式不正确')
    }
    const safePath = sanitizeImportPath(entry.path)
    if (safePath === '' || isIgnoredImportPath(safePath)) continue
    if (paths.has(safePath)) throw new SkillManagerError('invalid_import', `导入内容中有重名文件：${safePath}`)
    paths.add(safePath)
    // Windows folders are case-insensitive. Rejecting entries that differ only
    // by case avoids an archive silently overwriting one of its own files.
    const lower = safePath.toLowerCase()
    if (lowerPaths.has(lower)) {
      throw new SkillManagerError('invalid_import', `导入内容中有仅大小写不同的重名路径：${safePath}`)
    }
    lowerPaths.add(lower)
    if (entry.data.length > MAX_IMPORT_FILE_BYTES) {
      throw new SkillManagerError('import_too_large', `文件“${safePath}”超过大小上限`)
    }
    total += entry.data.length
    if (total > MAX_IMPORT_TOTAL_BYTES) {
      throw new SkillManagerError('import_too_large', '导入内容解压后的总大小超过 32 MB 上限')
    }
    if (files.length >= MAX_IMPORT_FILES) {
      throw new SkillManagerError('import_too_large', `导入内容中的文件过多（最多 ${MAX_IMPORT_FILES} 个）`)
    }
    files.push({ path: safePath, data: entry.data })
  }
  if (files.length === 0) throw new SkillManagerError('invalid_import', '没有收到可导入的文件')
  return files
}

function pathDepth(root) {
  return root === '' ? 0 : root.split('/').length
}

/**
 * Find the skill roots in a flat file list. A root is a directory containing
 * SKILL.md. When a root and a nested directory both have SKILL.md, the outer
 * skill owns the nested files as resources.
 * @param {Array<{path: string, data: Buffer}>} entries - sanitized files.
 * @returns {Array<{
 *   name: string, description: string, whenToUse?: string,
 *   invocation: {modelInvocable: boolean, userInvocable: boolean}, content: string,
 *   files: Array<{path: string, data: Buffer}>
 * }>} skills ready to write.
 */
export function collectSkills(entries) {
  const roots = new Set()
  for (const entry of entries) {
    const parts = entry.path.split('/')
    if (parts[parts.length - 1] === 'SKILL.md') roots.add(parts.slice(0, -1).join('/'))
  }
  if (roots.size === 0) {
    throw new SkillManagerError('invalid_import', '未找到 SKILL.md。请选择包含 SKILL.md 的技能文件夹，或将技能文件夹压缩成 ZIP。')
  }
  const ordered = [...roots].sort((a, b) => pathDepth(a) - pathDepth(b) || a.localeCompare(b))
  const selected = []
  for (const root of ordered) {
    if (selected.some(parent => parent === '' || root === parent || root.startsWith(parent + '/'))) continue
    selected.push(root)
  }

  const names = new Set()
  return selected.map((root) => {
    const files = []
    let skillBytes
    let skillLabel = root === '' ? 'SKILL.md' : `${root}/SKILL.md`
    for (const entry of entries) {
      if (root !== '' && entry.path !== root && !entry.path.startsWith(root + '/')) continue
      const relative = root === '' ? entry.path : entry.path.slice(root.length + 1)
      if (relative === '') continue
      files.push({ path: relative, data: entry.data })
      if (relative === 'SKILL.md') skillBytes = entry.data
    }
    if (skillBytes === undefined) throw new SkillManagerError('invalid_import', `技能“${skillLabel}”缺少 SKILL.md`)
    let parsed
    try {
      parsed = parseSkillDefinition(decodeUtf8(skillBytes, skillLabel))
    } catch (error) {
      if (error instanceof SkillManagerError) throw error
      throw new SkillManagerError('invalid_skill', `${skillLabel}：${describeError(error)}`)
    }
    if (names.has(parsed.name)) {
      throw new SkillManagerError('invalid_import', `导入内容包含重复的技能名称“${parsed.name}”`)
    }
    names.add(parsed.name)
    return { ...parsed, files }
  })
}

function toFolderEntries(payload) {
  if (!Array.isArray(payload.files) || payload.files.length === 0) {
    throw new SkillManagerError('invalid_import', '没有收到文件夹中的文件')
  }
  if (payload.files.length > MAX_IMPORT_FILES) {
    throw new SkillManagerError('import_too_large', `文件夹中的文件过多（最多 ${MAX_IMPORT_FILES} 个）`)
  }
  let total = 0
  const entries = []
  for (const file of payload.files) {
    if (typeof file !== 'object' || file === null || typeof file.path !== 'string' || typeof file.data !== 'string') {
      throw new SkillManagerError('invalid_import', '文件夹导入数据格式不正确')
    }
    // Check the base64 length before decoding so an oversized payload is not
    // needlessly allocated as bytes.
    if (file.data.length > Math.ceil(MAX_IMPORT_FILE_BYTES * 4 / 3) + 4) {
      throw new SkillManagerError('import_too_large', `文件“${file.path}”超过大小上限`)
    }
    const data = decodeBase64(file.data, `文件“${file.path}”`)
    total += data.length
    if (total > MAX_IMPORT_TOTAL_BYTES) {
      throw new SkillManagerError('import_too_large', '导入文件夹的总大小超过 32 MB 上限')
    }
    entries.push({ path: file.path, data })
  }
  return entries
}

/**
 * Host-side owner of the user skills root. The folder on disk is the source of
 * truth: top-level entries are enabled, and disabled entries are parked beside
 * them in DISABLED_DIR_NAME so DSH's filesystem provider no longer discovers
 * them. Both directory bundles and flat `.md` skills are supported.
 */
export class SkillManager {
  constructor(options = {}) {
    this.dataDir = options.dataDir ?? resolveDefaultDataDir()
    this.skillsDir = options.skillsDir ?? resolveUserSkillsDir()
    this.disabledDir = join(this.skillsDir, DISABLED_DIR_NAME)
    this.legacySkillsDir = join(this.dataDir, 'skills')
    this.stateFile = join(this.dataDir, 'state.json')
    this.logger = options.logger ?? console
    this.queue = Promise.resolve()
    this.initPromise = undefined
    this.invalidate = () => {}
  }

  /** Connect the provider's invalidation callback once the skill is registered. */
  setInvalidator(invalidate) {
    this.invalidate = typeof invalidate === 'function' ? invalidate : () => {}
  }

  serial(task) {
    const run = this.queue.then(task, task)
    this.queue = run.catch(() => {})
    return run
  }

  /**
   * Ensure the user skills root exists and migrate skills left by the old
   * per-plugin data directory. The promise is shared by concurrent callers.
   */
  ensureReady() {
    if (this.initPromise === undefined) {
      const init = this.initialize()
      this.initPromise = init.catch((error) => {
        this.initPromise = undefined
        throw error
      })
    }
    return this.initPromise
  }

  async initialize() {
    await mkdir(this.skillsDir, { recursive: true })
    await mkdir(this.disabledDir, { recursive: true })
    await this.migrateLegacyLayout()
  }

  async pathExists(path) {
    try {
      await lstat(path)
      return true
    } catch (error) {
      if (error?.code === 'ENOENT') return false
      throw error
    }
  }

  async readLegacyDisabled() {
    let raw
    try {
      raw = await readFile(this.stateFile, 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') return new Set()
      throw error
    }
    try {
      const parsed = JSON.parse(raw)
      if (typeof parsed !== 'object' || parsed === null || !Array.isArray(parsed.disabled)) {
        throw new Error('state.json 数据结构无效')
      }
      return new Set(parsed.disabled.filter(name => isSkillName(name)))
    } catch (error) {
      this.logger.warn?.(`[dsh-skill-manager] ignoring unreadable legacy state.json: ${describeError(error)}`)
      return new Set()
    }
  }

  async cleanupLegacyBookkeeping() {
    let removed = false
    try {
      await rmdir(this.legacySkillsDir)
      removed = true
    } catch (error) {
      if (error?.code === 'ENOENT') removed = true
      else if (error?.code !== 'ENOTEMPTY' && error?.code !== 'EEXIST') {
        this.logger.warn?.(`[dsh-skill-manager] could not remove legacy skills folder: ${describeError(error)}`)
      }
    }
    if (!removed) return
    await rm(this.stateFile, { force: true }).catch((error) => {
      this.logger.warn?.(`[dsh-skill-manager] could not remove legacy state.json: ${describeError(error)}`)
    })
  }

  async migrateLegacyLayout() {
    let entries
    try {
      entries = await readdir(this.legacySkillsDir, { withFileTypes: true })
    } catch (error) {
      if (error?.code === 'ENOENT') {
        await this.cleanupLegacyBookkeeping()
        return
      }
      throw error
    }
    const disabled = await this.readLegacyDisabled()
    let pending = 0
    for (const entry of entries) {
      if (!entry.isDirectory() || !isSkillName(entry.name)) {
        pending += 1
        continue
      }
      const source = join(this.legacySkillsDir, entry.name)
      let parsed
      try {
        parsed = parseSkillDefinition(await readFile(join(source, 'SKILL.md'), 'utf8'))
      } catch (error) {
        pending += 1
        this.logger.warn?.(`[dsh-skill-manager] leaving unreadable legacy skill ${entry.name}: ${describeError(error)}`)
        continue
      }
      if (parsed.name !== entry.name) {
        pending += 1
        this.logger.warn?.(`[dsh-skill-manager] leaving legacy skill ${entry.name}: its name field is ${parsed.name}`)
        continue
      }
      const targetRoot = disabled.has(parsed.name) ? this.disabledDir : this.skillsDir
      const destination = join(targetRoot, entry.name)
      if (await this.pathExists(destination)) {
        pending += 1
        this.logger.warn?.(`[dsh-skill-manager] leaving legacy skill ${entry.name}: destination already exists`)
        continue
      }
      try {
        await rename(source, destination)
      } catch (error) {
        pending += 1
        this.logger.warn?.(`[dsh-skill-manager] could not migrate legacy skill ${entry.name}: ${describeError(error)}`)
      }
    }
    if (pending === 0) {
      await this.cleanupLegacyBookkeeping()
    } else {
      this.logger.warn?.(`[dsh-skill-manager] legacy skills remain in ${this.legacySkillsDir}; resolve them and reload the plugin`)
    }
  }

  /**
   * Read one direct entry as a skill. Directories are directory bundles with
   * SKILL.md; files are flat skills with a .md extension.
   */
  async loadEntry(root, entry, enabled) {
    const entryPath = join(root, entry.name)
    let type = entry.isDirectory() ? 'directory' : entry.isFile() ? 'file' : undefined
    if (entry.isSymbolicLink()) {
      try {
        const target = await stat(entryPath)
        type = target.isDirectory() ? 'directory' : target.isFile() ? 'file' : undefined
      } catch (error) {
        if (error?.code === 'ENOENT') return undefined
        throw error
      }
    }
    if (type === undefined) return undefined
    if (type === 'file' && !entry.name.endsWith('.md')) return undefined

    let skillMdPath
    let directory
    if (type === 'directory') {
      skillMdPath = join(entryPath, 'SKILL.md')
      directory = entryPath
    } else {
      skillMdPath = entryPath
      directory = root
    }
    let raw
    try {
      raw = await readFile(skillMdPath, 'utf8')
    } catch (error) {
      if (type === 'directory' && error?.code === 'ENOENT') return undefined
      throw error
    }
    const parsed = parseSkillDefinition(raw)
    return {
      ...parsed,
      enabled,
      kind: type,
      entryName: entry.name,
      entryPath,
      skillMdPath,
      directory,
    }
  }

  /** Scan one physical root for valid skills. */
  async scanRoot(root, enabled) {
    let entries
    try {
      entries = await readdir(root, { withFileTypes: true })
    } catch (error) {
      if (error?.code === 'ENOENT') return []
      throw error
    }
    const skills = []
    for (const entry of entries) {
      if (entry.name === '.system') continue
      if (root === this.skillsDir && entry.name === DISABLED_DIR_NAME) continue
      if (entry.name.startsWith('.staging-') || entry.name.startsWith('.deleting-')) continue
      try {
        const skill = await this.loadEntry(root, entry, enabled)
        if (skill !== undefined) skills.push(skill)
      } catch (error) {
        this.logger.warn?.(`[dsh-skill-manager] skipping invalid skill entry ${entry.name}: ${describeError(error)}`)
      }
    }
    return skills
  }

  /**
   * Read every valid skill in the user root plus its enabled state. Enabled
   * skills are direct children of the root; disabled ones are parked in the
   * hidden managed folder inside it.
   */
  async scanAll() {
    await this.ensureReady()
    const active = await this.scanRoot(this.skillsDir, true)
    const inactive = await this.scanRoot(this.disabledDir, false)
    const byName = new Map()
    for (const skill of [...active, ...inactive]) {
      if (byName.has(skill.name)) {
        this.logger.warn?.(`[dsh-skill-manager] ignoring duplicate skill name ${skill.name} at ${skill.entryPath}`)
        continue
      }
      byName.set(skill.name, skill)
    }
    return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name))
  }

  /**
   * Read every valid skill under the user skills root plus its enabled state.
   * @returns {Promise<Array<{
   *   name: string, description: string, whenToUse?: string,
   *   invocation: {modelInvocable: boolean, userInvocable: boolean},
   *   content: string, enabled: boolean, kind: 'directory'|'file',
   *   entryName: string, entryPath: string, directory: string, skillMdPath: string
   * }>>} skills sorted by name.
   */
  async listDetailed() {
    return this.scanAll()
  }

  /** Public list shape for the management UI. Paths never leave the Host. */
  async list() {
    const skills = await this.listDetailed()
    return skills.map(skill => ({
      name: skill.name,
      description: skill.description,
      ...(skill.whenToUse === undefined ? {} : { whenToUse: skill.whenToUse }),
      enabled: skill.enabled,
      invocation: skill.invocation,
    }))
  }

  /**
   * Read one skill's full SKILL.md body for the detail dialog. Paths and
   * resource locations stay on the Host. Disabled skills remain readable so
   * their detail page can offer Enable.
   */
  async detail(name) {
    if (!isSkillName(name)) throw new SkillManagerError('invalid_request', '技能名称无效')
    const skill = (await this.listDetailed()).find(item => item.name === name)
    if (skill === undefined) throw new SkillManagerError('not_found', `技能“${name}”不存在`, 404)
    return {
      name: skill.name,
      description: skill.description,
      ...(skill.whenToUse === undefined ? {} : { whenToUse: skill.whenToUse }),
      invocation: skill.invocation,
      enabled: skill.enabled,
      content: skill.content,
    }
  }

  /**
   * A DSH SkillProvider view of the enabled user skills. In sessions whose
   * preset mounts skill-filesystem, that nearer provider reads the same files;
   * this global provider also keeps enabled user skills visible to presets
   * without a filesystem skill provider.
   */
  provider() {
    return {
      name: MANAGED_PROVIDER,
      list: async (options = {}) => {
        options.signal?.throwIfAborted()
        const skills = await this.listDetailed()
        options.signal?.throwIfAborted()
        return skills.filter(skill => skill.enabled).map(skill => ({
          name: skill.name,
          description: skill.description,
          ...(skill.whenToUse === undefined ? {} : { whenToUse: skill.whenToUse }),
          invocation: skill.invocation,
          source: MANAGED_SOURCE,
          provider: MANAGED_PROVIDER,
          rank: MANAGED_RANK,
          path: skill.skillMdPath,
          resourceBase: { kind: 'directory', path: skill.directory },
          locator: { name: skill.name },
        }))
      },
      get: async (candidate, options = {}) => {
        options.signal?.throwIfAborted()
        const skill = await this.listDetailed().then(all => all.find(item => item.name === candidate.name))
        options.signal?.throwIfAborted()
        if (skill === undefined || !skill.enabled) return undefined
        return {
          name: skill.name,
          description: skill.description,
          ...(skill.whenToUse === undefined ? {} : { whenToUse: skill.whenToUse }),
          invocation: skill.invocation,
          source: MANAGED_SOURCE,
          provider: MANAGED_PROVIDER,
          path: skill.skillMdPath,
          resourceBase: { kind: 'directory', path: skill.directory },
          content: skill.content,
        }
      },
    }
  }

  /** Decode a folder or ZIP upload into a validated list of skills. */
  decodeImport(payload) {
    if (typeof payload !== 'object' || payload === null) {
      throw new SkillManagerError('invalid_request', '导入请求格式不正确')
    }
    let entries
    if (payload.kind === 'folder') {
      entries = toFolderEntries(payload)
    } else if (payload.kind === 'zip') {
      if (typeof payload.data !== 'string') throw new SkillManagerError('invalid_request', '没有收到 ZIP 文件内容')
      if (payload.data.length > Math.ceil(MAX_IMPORT_TOTAL_BYTES * 4 / 3) + 4) {
        throw new SkillManagerError('import_too_large', 'ZIP 文件超过 32 MB 上限')
      }
      const buffer = decodeBase64(payload.data, 'ZIP 文件')
      if (buffer.length === 0) throw new SkillManagerError('invalid_zip', 'ZIP 文件为空')
      try {
        entries = readZip(buffer)
      } catch (error) {
        throw new SkillManagerError(error?.code === 'IMPORT_TOO_LARGE' ? 'import_too_large' : 'invalid_zip', describeError(error))
      }
    } else {
      throw new SkillManagerError('invalid_request', '仅支持文件夹或 ZIP 格式的技能')
    }
    return collectSkills(validateEntryList(entries))
  }

  /**
   * Import a folder or ZIP payload and write enabled skill folders directly
   * into the user skills root.
   * @param {object} payload - `{ kind: 'folder', files: [...] }` or `{ kind: 'zip', data: base64 }`.
   * @returns {Promise<{ added: object[], rejected: Array<{name?: string, message: string}> }>} outcome.
   */
  async importPayload(payload) {
    const prepared = this.decodeImport(payload)
    return this.serial(async () => {
      await this.ensureReady()
      const existingNames = new Set((await this.scanAll()).map(skill => skill.name.toLowerCase()))
      const entryNames = new Set()
      for (const root of [this.skillsDir, this.disabledDir]) {
        for (const name of await readdir(root)) {
          if (name.startsWith('.staging-') || name.startsWith('.deleting-')) continue
          entryNames.add(name.toLowerCase())
        }
      }
      const added = []
      const rejected = []
      const accepted = []
      for (const skill of prepared) {
        const lower = skill.name.toLowerCase()
        if (existingNames.has(lower) || entryNames.has(lower)) {
          rejected.push({ name: skill.name, message: `已存在同名技能“${skill.name}”，请先删除旧技能` })
          continue
        }
        existingNames.add(lower)
        entryNames.add(lower)
        accepted.push(skill)
      }
      if (accepted.length === 0) {
        throw new SkillManagerError('conflict', rejected.map(item => item.message).join('；'), 409)
      }

      const written = []
      try {
        for (const skill of accepted) {
          // Stage below the hidden folder: DSH's filesystem provider only
          // discovers direct children of the user root, so in-progress writes
          // never appear in the skill catalog.
          const staging = join(this.disabledDir, `.staging-${skill.name}-${randomBytes(5).toString('hex')}`)
          const target = join(this.skillsDir, skill.name)
          await mkdir(staging, { recursive: true })
          try {
            for (const file of skill.files) {
              const relativeParts = file.path.split('/')
              const destination = join(staging, ...relativeParts)
              const relativeCheck = destination.slice(staging.length + sep.length)
              if (relativeCheck.startsWith('..') || destination === staging) {
                throw new SkillManagerError('invalid_import', `文件路径超出技能目录：${file.path}`)
              }
              await mkdir(dirname(destination), { recursive: true })
              await writeFile(destination, file.data, { flag: 'wx' })
            }
            await rename(staging, target)
          } catch (error) {
            await rm(staging, { recursive: true, force: true }).catch(() => {})
            throw error
          }
          written.push({ name: skill.name, target })
          added.push({
            name: skill.name,
            description: skill.description,
            ...(skill.whenToUse === undefined ? {} : { whenToUse: skill.whenToUse }),
            enabled: true,
            invocation: skill.invocation,
          })
        }
      } catch (error) {
        for (const item of written.reverse()) {
          await rm(item.target, { recursive: true, force: true }).catch(() => {})
        }
        throw error
      }

      if (added.length > 0) this.invalidate()
      return { added, rejected }
    })
  }

  /**
   * Toggle a skill by moving it between the top-level root (visible to DSH's
   * filesystem provider) and the hidden managed folder inside that root.
   */
  async setEnabled(name, enabled) {
    if (!isSkillName(name)) throw new SkillManagerError('invalid_request', '技能名称无效')
    if (typeof enabled !== 'boolean') throw new SkillManagerError('invalid_request', 'enabled 必须是布尔值')
    return this.serial(async () => {
      const all = await this.scanAll()
      const skill = all.find(item => item.name === name)
      if (skill === undefined) throw new SkillManagerError('not_found', `技能“${name}”不存在`, 404)
      if (skill.enabled === enabled) return { name, enabled }
      const destination = join(enabled ? this.skillsDir : this.disabledDir, skill.entryName)
      if (await this.pathExists(destination)) {
        throw new SkillManagerError('conflict', `无法切换“${name}”：目标位置已存在同名项`, 409)
      }
      await rename(skill.entryPath, destination)
      this.invalidate()
      return { name, enabled }
    })
  }

  async remove(name) {
    if (!isSkillName(name)) throw new SkillManagerError('invalid_request', '技能名称无效')
    return this.serial(async () => {
      const all = await this.scanAll()
      const skill = all.find(item => item.name === name)
      if (skill === undefined) throw new SkillManagerError('not_found', `技能“${name}”不存在`, 404)
      const trash = join(this.disabledDir, `.deleting-${randomBytes(5).toString('hex')}-${skill.entryName}`)
      await rename(skill.entryPath, trash)
      await rm(trash, { recursive: true, force: true }).catch((error) => {
        this.logger.warn?.(`[dsh-skill-manager] failed to remove staged skill entry: ${describeError(error)}`)
      })
      this.invalidate()
      return { name }
    })
  }
}
