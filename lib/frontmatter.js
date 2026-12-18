/**
 * Small, dependency-free YAML frontmatter reader for SKILL.md files.
 *
 * DSH skills use a deliberately small frontmatter vocabulary. Supporting the
 * scalar, quoted, folded/literal block, and invocation forms here keeps the
 * plugin self-contained in the desktop distribution.
 */

export const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function isSkillName(value) {
  return typeof value === 'string' && SKILL_NAME.test(value)
}

function stripBom(text) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

function splitLines(text) {
  return stripBom(text).replace(/\r\n?/g, '\n').split('\n')
}

function unquoteScalar(value) {
  const trimmed = value.trim()
  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) {
    try {
      const parsed = JSON.parse(trimmed)
      if (typeof parsed === 'string') return parsed
    } catch {
      // Fall through to the permissive unescape below.
    }
    return trimmed.slice(1, -1)
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '\r')
      .replace(/\\t/g, '\t')
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\')
  }
  if (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) {
    return trimmed.slice(1, -1).replace(/''/g, "'")
  }
  return trimmed
}

function decorativeIndent(line) {
  return line.length - line.trimStart().length
}

function blockValue(lines, start, style, parentIndent) {
  const collected = []
  let cursor = start
  let contentIndent = null

  while (cursor < lines.length) {
    const line = lines[cursor]
    if (line.trim() === '') {
      collected.push('')
      cursor += 1
      continue
    }
    const indent = decorativeIndent(line)
    if (indent <= parentIndent) break
    if (contentIndent === null) contentIndent = indent
    collected.push(line.slice(Math.min(indent, contentIndent)))
    cursor += 1
  }

  // Drop indentation-only lines at the end before applying chomping.
  while (collected.length > 0 && collected[collected.length - 1] === '') collected.pop()

  let value
  if (style.startsWith('>')) {
    value = ''
    for (let i = 0; i < collected.length; i += 1) {
      const line = collected[i]
      if (i === 0) value += line
      else if (line === '' || collected[i - 1] === '') value += '\n' + line
      else value += ' ' + line
    }
  } else {
    value = collected.join('\n')
  }
  return { value: value.trim(), next: cursor }
}

/**
 * Parse the small frontmatter subset used by skills.
 * Unknown nested structures are ignored; top-level scalar fields are kept.
 * @param {string} raw - SKILL.md source text.
 * @returns {{ data: Record<string, unknown>, body: string }}
 */
export function parseFrontmatter(raw) {
  if (typeof raw !== 'string') throw new Error('SKILL.md 不是文本文件')
  const lines = splitLines(raw)
  if (lines[0] !== '---') throw new Error('SKILL.md 缺少 YAML frontmatter（首行必须是 ---）')
  let closing = -1
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i] === '---') {
      closing = i
      break
    }
  }
  if (closing < 0) throw new Error('SKILL.md 的 YAML frontmatter 缺少结束标记 ---')

  const data = {}
  let i = 1
  while (i < closing) {
    const line = lines[i]
    if (line.trim() === '' || /^\s*#/.test(line)) {
      i += 1
      continue
    }
    // Only top-level keys are part of the skill contract. Indented lines
    // belong to a nested value (for example `metadata:`) and are skipped.
    if (/^\s/.test(line)) {
      i += 1
      continue
    }
    const match = line.match(/^(?:"([^"]+)"|'([^']+)'|([A-Za-z0-9_-]+))\s*:\s*(.*)$/)
    if (match === null) {
      i += 1
      continue
    }
    const key = match[1] ?? match[2] ?? match[3]
    const rawValue = match[4] ?? ''
    const value = rawValue.trim()
    i += 1

    if (/^[|>][+-]?\s*$/.test(value)) {
      const block = blockValue(lines, i, value[0], 0)
      data[key] = block.value
      i = block.next
      continue
    }

    if (value === '') {
      // A key without an inline value is either null or a nested collection.
      // A nested collection is outside our contract, so consume its indented
      // block without turning it into a scalar value.
      let cursor = i
      let hadNested = false
      while (cursor < closing) {
        const nested = lines[cursor]
        if (nested.trim() === '') {
          cursor += 1
          continue
        }
        if (!/^\s/.test(nested)) break
        hadNested = true
        cursor += 1
      }
      if (hadNested) i = cursor
      continue
    }

    if (/^["']/.test(value)) {
      // Quoted scalars must end on the same line in the subset supported here.
      data[key] = unquoteScalar(value)
      continue
    }

    // A plain scalar may continue on indented lines. YAML folds those line
    // breaks to spaces unless the value is in a block scalar.
    const continuation = []
    let cursor = i
    while (cursor < closing) {
      const next = lines[cursor]
      if (next.trim() === '') {
        continuation.push('')
        cursor += 1
        continue
      }
      if (!/^\s/.test(next)) break
      continuation.push(next.trim())
      cursor += 1
    }
    if (continuation.length > 0) {
      i = cursor
      const joined = value + ' ' + continuation.join(' ').replace(/\s+/g, ' ').trim()
      data[key] = stripPlainComment(joined).trim()
    } else {
      data[key] = stripPlainComment(value).trim()
    }
  }

  return { data, body: lines.slice(closing + 1).join('\n') }
}

function stripPlainComment(value) {
  // In YAML a comment begins at a # preceded by whitespace. A hash inside a
  // URL or an identifier is kept.
  const index = value.search(/\s+#/)
  return index < 0 ? value : value.slice(0, index)
}

function readString(data, key) {
  const value = data[key]
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined
}

function readOptionalString(data, key) {
  return readString(data, key)
}

function rejectLegacyInvocationKey(data, legacy, canonical) {
  if (Object.prototype.hasOwnProperty.call(data, legacy)) {
    throw new Error(`frontmatter 字段 "${legacy}" 不受支持，请改用 "${canonical}"`)
  }
}

function frontmatterBoolean(data, key) {
  if (!Object.prototype.hasOwnProperty.call(data, key)) return undefined
  let value = data[key]
  if (value === undefined) return undefined
  if (typeof value === 'boolean') return value
  if (value === 1 || value === '1') return true
  if (value === 0 || value === '0') return false
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    if (normalized === 'true' || normalized === 'yes' || normalized === 'on') return true
    if (normalized === 'false' || normalized === 'no' || normalized === 'off') return false
  }
  throw new Error(`frontmatter 字段 "${key}" 必须是 true 或 false`)
}

/**
 * Parse and validate a SKILL.md source into the fields DSH consumes.
 * @param {string} raw - complete SKILL.md source.
 * @returns {{
 *   name: string,
 *   description: string,
 *   whenToUse?: string,
 *   invocation: { modelInvocable: boolean, userInvocable: boolean },
 *   content: string
 * }}
 */
export function parseSkillDefinition(raw) {
  const { data, body } = parseFrontmatter(raw)
  const name = readString(data, 'name')
  const description = readString(data, 'description')
  if (name === undefined) throw new Error('frontmatter 缺少必填字段 name')
  if (description === undefined) throw new Error('frontmatter 缺少必填字段 description')
  if (!isSkillName(name)) {
    throw new Error('name 必须为小写字母、数字和连字符组成的 kebab-case（例如 my-skill）')
  }

  rejectLegacyInvocationKey(data, 'disableModelInvocation', 'disable-model-invocation')
  rejectLegacyInvocationKey(data, 'modelInvocable', 'disable-model-invocation')
  rejectLegacyInvocationKey(data, 'userInvocable', 'user-invocable')
  const disableModelInvocation = frontmatterBoolean(data, 'disable-model-invocation')
  const userInvocable = frontmatterBoolean(data, 'user-invocable')
  const whenToUse = readOptionalString(data, 'whenToUse')

  return {
    name,
    description,
    ...(whenToUse === undefined ? {} : { whenToUse }),
    invocation: {
      modelInvocable: disableModelInvocation !== true,
      userInvocable: userInvocable !== false,
    },
    content: body.trim(),
  }
}
