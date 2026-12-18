import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { deflateRawSync } from 'node:zlib'
import test from 'node:test'
import { parseSkillDefinition } from '../lib/frontmatter.js'
import { DISABLED_DIR_NAME, SkillManager, SkillManagerError } from '../lib/skill-manager.js'
import { readZip } from '../lib/zip.js'

const silentLogger = { warn() {} }

const SKILL = `---
name: writer
description: 把技术要点写成清晰的中文说明。
whenToUse: 当用户要求撰写或改写技术文档时使用。
---

# Writer

先列出读者最关心的问题，再给出简洁说明。
`

const OTHER = `---
name: checker
description: 检查 JSON 语法并给出修改建议。
disable-model-invocation: false
user-invocable: true
---

# Checker

逐项校验字段并报告问题。
`

function crc32(data) {
  let c = 0xffffffff
  for (let i = 0; i < data.length; i += 1) {
    c ^= data[i]
    for (let k = 0; k < 8; k += 1) c = (c & 1) !== 0 ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1)
  }
  return (c ^ 0xffffffff) >>> 0
}

function makeZip(entries) {
  assert.ok(entries.length < 0xffff)
  const localParts = []
  const centralParts = []
  let offset = 0
  for (const entry of entries) {
    const name = Buffer.from(entry.path, 'utf8')
    const data = entry.data ?? Buffer.alloc(0)
    const compressed = deflateRawSync(data)
    const crc = crc32(data)
    const flags = 0x800
    const method = 8
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(flags, 6)
    local.writeUInt16LE(method, 8)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(compressed.length, 18)
    local.writeUInt32LE(data.length, 22)
    local.writeUInt16LE(name.length, 26)
    localParts.push(local, name, compressed)
    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(20, 4)
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(flags, 8)
    central.writeUInt16LE(method, 10)
    central.writeUInt32LE(crc, 16)
    central.writeUInt32LE(compressed.length, 20)
    central.writeUInt32LE(data.length, 24)
    central.writeUInt16LE(name.length, 28)
    central.writeUInt32LE(offset, 42)
    centralParts.push(central, name)
    offset += local.length + name.length + compressed.length
  }
  const central = Buffer.concat(centralParts)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(entries.length, 8)
  eocd.writeUInt16LE(entries.length, 10)
  eocd.writeUInt32LE(central.length, 12)
  eocd.writeUInt32LE(offset, 16)
  return Buffer.concat([...localParts, central, eocd])
}

function folderPayload(prefix, files) {
  return {
    kind: 'folder',
    files: Object.entries(files).map(([path, content]) => ({
      path: `${prefix}/${path}`,
      data: Buffer.from(content).toString('base64'),
    })),
  }
}

function newManager(root, options = {}) {
  return new SkillManager({
    dataDir: join(root, 'data'),
    skillsDir: join(root, 'skills'),
    logger: silentLogger,
    ...options,
  })
}

test('frontmatter parser handles plain, quoted, block, and invocation fields', () => {
  const parsed = parseSkillDefinition(SKILL)
  assert.equal(parsed.name, 'writer')
  assert.equal(parsed.description, '把技术要点写成清晰的中文说明。')
  assert.equal(parsed.whenToUse, '当用户要求撰写或改写技术文档时使用。')
  assert.deepEqual(parsed.invocation, { modelInvocable: true, userInvocable: true })
  assert.match(parsed.content, /^# Writer/)

  const block = parseSkillDefinition('---\nname: block-skill\ndescription: >-\n  A folded\n  description.\nuser-invocable: no\n---\n\nBody\n')
  assert.equal(block.description, 'A folded description.')
  assert.deepEqual(block.invocation, { modelInvocable: true, userInvocable: false })

  const quoted = parseSkillDefinition('---\nname: "quoted-skill"\ndescription: \'It\'\'s quoted: yes\'\n---\nBody\n')
  assert.equal(quoted.name, 'quoted-skill')
  assert.equal(quoted.description, "It's quoted: yes")

  assert.throws(() => parseSkillDefinition('---\nname: Bad Name\ndescription: x\n---\nx'), /kebab-case/)
  assert.throws(() => parseSkillDefinition('---\nname: no-desc\n---\nx'), /description/)
  assert.throws(() => parseSkillDefinition('---\nname: missing-close\ndescription: x\n'), /结束标记/)
  assert.throws(() => parseSkillDefinition('---\nname: flag\ndescription: x\ndisable-model-invocation: maybe\n---\nx'), /true 或 false/)
})

test('ZIP reader extracts nested files, rejects traversal, and supports multi-skill archives', () => {
  const zip = makeZip([
    { path: 'bundle/writer/SKILL.md', data: Buffer.from(SKILL) },
    { path: 'bundle/writer/references/guide.md', data: Buffer.from('guide') },
  ])
  const entries = readZip(zip)
  assert.deepEqual(entries.map(entry => entry.path), [
    'bundle/writer/SKILL.md',
    'bundle/writer/references/guide.md',
  ])
  assert.match(entries[0].data.toString('utf8'), /name: writer/)

  assert.throws(() => readZip(makeZip([{ path: '../evil.md', data: Buffer.from('bad') }])), /不能包含 \.\./)
  assert.throws(() => readZip(makeZip([{ path: '/absolute.md', data: Buffer.from('bad') }])), /绝对路径/)
  assert.throws(() => readZip(Buffer.from('not a zip')), /不是有效的 ZIP/)
})

test('SkillManager writes imported skills into the user skills root, toggles, and deletes', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-skill-manager-test-'))
  try {
    const manager = newManager(root)
    let invalidations = 0
    manager.setInvalidator(() => { invalidations += 1 })

    assert.deepEqual(await manager.list(), [])
    assert.deepEqual(await manager.provider().list({}), [])

    const imported = await manager.importPayload(folderPayload('writer', {
      'SKILL.md': SKILL,
      'references/example.md': '# Example\n',
    }))
    assert.equal(imported.added.length, 1)
    assert.equal(imported.rejected.length, 0)
    assert.equal(invalidations, 1)

    const listed = await manager.list()
    assert.equal(listed.length, 1)
    assert.equal(listed[0].name, 'writer')
    assert.equal(listed[0].enabled, true)
    assert.equal(listed[0].description, '把技术要点写成清晰的中文说明。')
    assert.equal('directory' in listed[0], false)
    assert.equal(await readFile(join(root, 'skills', 'writer', 'references', 'example.md'), 'utf8'), '# Example\n')
    assert.equal(await stat(join(root, 'skills', 'writer', 'SKILL.md')).then(() => true), true)
    assert.deepEqual(await readdir(join(root, 'skills', DISABLED_DIR_NAME)), [])
    assert.equal(await stat(join(root, 'data')).then(() => true).catch(() => false), false)

    const candidates = await manager.provider().list({ cwd: 'C:/some/other/project' })
    assert.equal(candidates.length, 1)
    assert.equal(candidates[0].name, 'writer')
    assert.equal(candidates[0].provider, 'dsh-skill-manager')
    assert.equal(candidates[0].rank, 400)
    assert.equal(candidates[0].source, 'user-dsh')
    assert.equal(candidates[0].resourceBase.kind, 'directory')
    const loaded = await manager.provider().get(candidates[0], {})
    assert.match(loaded.content, /^# Writer/)
    assert.equal(loaded.description, candidates[0].description)
    const detail = await manager.detail('writer')
    assert.equal(detail.name, 'writer')
    assert.equal(detail.description, '把技术要点写成清晰的中文说明。')
    assert.deepEqual(detail.invocation, { modelInvocable: true, userInvocable: true })
    assert.equal(detail.enabled, true)
    assert.match(detail.content, /^# Writer/)
    assert.match(detail.content, /先列出读者最关心的问题/)
    assert.equal('directory' in detail, false)

    await manager.setEnabled('writer', false)
    assert.equal((await manager.list())[0].enabled, false)
    assert.deepEqual(await manager.provider().list({}), [])
    assert.equal(await manager.provider().get(candidates[0], {}), undefined)
    await assert.rejects(() => stat(join(root, 'skills', 'writer')), { code: 'ENOENT' })
    assert.equal(await stat(join(root, 'skills', DISABLED_DIR_NAME, 'writer', 'SKILL.md')).then(() => true), true)
    const disabledDetail = await manager.detail('writer')
    assert.equal(disabledDetail.enabled, false)
    assert.match(disabledDetail.content, /^# Writer/)

    await assert.rejects(() => manager.importPayload(folderPayload('writer', { 'SKILL.md': SKILL })), (error) => {
      assert.ok(error instanceof SkillManagerError)
      assert.equal(error.status, 409)
      assert.match(error.message, /已存在同名技能/)
      return true
    })

    await manager.setEnabled('writer', true)
    assert.equal((await manager.provider().list({})).length, 1)
    assert.equal(await stat(join(root, 'skills', 'writer', 'SKILL.md')).then(() => true), true)

    await manager.remove('writer')
    assert.deepEqual(await manager.list(), [])
    await assert.rejects(() => stat(join(root, 'skills', 'writer')), { code: 'ENOENT' })
    await assert.rejects(() => stat(join(root, 'skills', DISABLED_DIR_NAME, 'writer')), { code: 'ENOENT' })
    await assert.rejects(() => manager.remove('writer'), (error) => error.status === 404)
    await assert.rejects(() => manager.detail('writer'), (error) => error.status === 404)
    await assert.rejects(() => manager.detail('Bad Name'), (error) => error.status === 400)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('SkillManager imports wrapped and multiple skills from ZIP archives', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-skill-manager-zip-test-'))
  try {
    const manager = newManager(root)
    const wrapped = makeZip([
      { path: 'writer/SKILL.md', data: Buffer.from(SKILL) },
      { path: 'writer/scripts/run.sh', data: Buffer.from('echo writer') },
    ])
    const first = await manager.importPayload({ kind: 'zip', data: wrapped.toString('base64') })
    assert.deepEqual(first.added.map(item => item.name), ['writer'])
    assert.equal(await readFile(join(root, 'skills', 'writer', 'scripts', 'run.sh'), 'utf8'), 'echo writer')

    const multiple = makeZip([
      { path: 'skills/checker/SKILL.md', data: Buffer.from(OTHER) },
      { path: 'skills/another/SKILL.md', data: Buffer.from('---\nname: another\ndescription: 另一个技能。\n---\nBody') },
    ])
    const second = await manager.importPayload({ kind: 'zip', data: multiple.toString('base64') })
    assert.deepEqual(second.added.map(item => item.name).sort(), ['another', 'checker'])
    assert.deepEqual((await manager.list()).map(item => item.name), ['another', 'checker', 'writer'])
    const enabled = (await manager.provider().list({})).map(item => item.name)
    assert.deepEqual(enabled, ['another', 'checker', 'writer'])
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('SkillManager rejects missing SKILL.md and malformed imports without writing', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-skill-manager-bad-test-'))
  try {
    const manager = newManager(root)
    await assert.rejects(() => manager.importPayload(folderPayload('empty', { 'README.md': '# nothing' })), /未找到 SKILL\.md/)
    await assert.rejects(() => manager.importPayload({
      kind: 'folder',
      files: [{ path: 'bad/SKILL.md', data: Buffer.from('---\nname: Bad Name\ndescription: x\n---\n').toString('base64') }],
    }), /name 必须为/)
    await assert.rejects(() => manager.importPayload({ kind: 'zip', data: 'not-base64!' }), /Base64/)
    assert.deepEqual(await manager.list(), [])
    assert.deepEqual(await readdir(join(root, 'skills')), [DISABLED_DIR_NAME])
    assert.deepEqual(await readdir(join(root, 'skills', DISABLED_DIR_NAME)), [])
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('enabled state survives a new manager instance (restart)', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-skill-manager-restart-test-'))
  try {
    const first = newManager(root)
    await first.importPayload(folderPayload('writer', { 'SKILL.md': SKILL }))
    await first.setEnabled('writer', false)
    const second = newManager(root)
    assert.equal((await second.list())[0].enabled, false)
    assert.deepEqual(await second.provider().list({}), [])
    await second.setEnabled('writer', true)
    assert.equal((await second.provider().list({})).length, 1)
    assert.equal(await stat(join(root, 'skills', 'writer', 'SKILL.md')).then(() => true), true)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('empty state creates the user root and cleans stale legacy bookkeeping', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-skill-manager-empty-test-'))
  try {
    await mkdir(join(root, 'data'), { recursive: true })
    await writeFile(join(root, 'data', 'state.json'), JSON.stringify({ version: 1, disabled: [] }))
    const manager = newManager(root)
    assert.deepEqual(await manager.list(), [])
    assert.deepEqual(await readdir(join(root, 'skills')), [DISABLED_DIR_NAME])
    assert.deepEqual(await readdir(join(root, 'skills', DISABLED_DIR_NAME)), [])
    await assert.rejects(() => stat(join(root, 'data', 'state.json')), { code: 'ENOENT' })
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('SkillManager scans and manages pre-existing directory and flat skills in the user root', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-skill-manager-root-test-'))
  try {
    const skillsDir = join(root, 'skills')
    const disabledDir = join(skillsDir, DISABLED_DIR_NAME)
    await mkdir(join(skillsDir, 'existing-folder'), { recursive: true })
    await writeFile(join(skillsDir, 'existing-folder', 'SKILL.md'), '---\nname: existing-skill\ndescription: 用户目录中已有的技能。\n---\n\n# Existing\n')
    await writeFile(join(skillsDir, 'notes.md'), '---\nname: flat-skill\ndescription: 用户目录中的单文件技能。\n---\n\n# Flat\n')

    const manager = newManager(root)
    assert.deepEqual((await manager.list()).map(item => ({ name: item.name, enabled: item.enabled })), [
      { name: 'existing-skill', enabled: true },
      { name: 'flat-skill', enabled: true },
    ])
    const details = await manager.listDetailed()
    assert.deepEqual(details.map(item => item.kind), ['directory', 'file'])

    const candidates = await manager.provider().list({ cwd: 'C:/anywhere' })
    assert.deepEqual(candidates.map(item => item.name), ['existing-skill', 'flat-skill'])
    assert.equal(candidates[0].resourceBase.path, join(skillsDir, 'existing-folder'))
    assert.equal(candidates[1].path, join(skillsDir, 'notes.md'))
    assert.equal(candidates[1].resourceBase.path, skillsDir)
    const loaded = await manager.provider().get(candidates[1], {})
    assert.equal(loaded.description, '用户目录中的单文件技能。')
    assert.match(loaded.content, /^# Flat/)

    await manager.setEnabled('flat-skill', false)
    assert.equal((await manager.list()).find(item => item.name === 'flat-skill').enabled, false)
    await assert.rejects(() => stat(join(skillsDir, 'notes.md')), { code: 'ENOENT' })
    assert.equal(await stat(join(disabledDir, 'notes.md')).then(() => true), true)
    assert.deepEqual((await manager.provider().list({})).map(item => item.name), ['existing-skill'])

    await manager.setEnabled('existing-skill', false)
    assert.equal(await stat(join(disabledDir, 'existing-folder', 'SKILL.md')).then(() => true), true)
    assert.deepEqual(await manager.provider().list({}), [])

    await assert.rejects(() => manager.importPayload(folderPayload('flat-skill', {
      'SKILL.md': '---\nname: flat-skill\ndescription: 与现有单文件技能同名。\n---\nX',
    })), (error) => error.status === 409 && /已存在同名技能/.test(error.message))

    await manager.setEnabled('flat-skill', true)
    assert.equal(await stat(join(skillsDir, 'notes.md')).then(() => true), true)
    await manager.remove('existing-skill')
    assert.deepEqual((await manager.list()).map(item => item.name), ['flat-skill'])
    await assert.rejects(() => stat(join(disabledDir, 'existing-folder')), { code: 'ENOENT' })
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('SkillManager migrates legacy plugin skills into the user root and preserves disabled state', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-skill-manager-migrate-test-'))
  try {
    const dataDir = join(root, 'data')
    const skillsDir = join(root, 'skills')
    const legacyDir = join(dataDir, 'skills')
    await mkdir(join(legacyDir, 'writer'), { recursive: true })
    await mkdir(join(legacyDir, 'checker'), { recursive: true })
    await mkdir(join(skillsDir, 'other-user-skill'), { recursive: true })
    await writeFile(join(legacyDir, 'writer', 'SKILL.md'), SKILL)
    await writeFile(join(legacyDir, 'checker', 'SKILL.md'), OTHER)
    await writeFile(join(skillsDir, 'other-user-skill', 'SKILL.md'), '---\nname: other-user-skill\ndescription: 用户原有的其它技能。\n---\n\n# Other\n')
    await writeFile(join(dataDir, 'state.json'), JSON.stringify({ version: 1, disabled: ['checker'] }))

    const manager = newManager(root)
    assert.deepEqual((await manager.list()).map(item => [item.name, item.enabled]), [
      ['checker', false],
      ['other-user-skill', true],
      ['writer', true],
    ])
    assert.equal(await stat(join(skillsDir, 'writer', 'SKILL.md')).then(() => true), true)
    assert.equal(await stat(join(skillsDir, DISABLED_DIR_NAME, 'checker', 'SKILL.md')).then(() => true), true)
    assert.equal(await stat(join(skillsDir, 'other-user-skill', 'SKILL.md')).then(() => true), true)
    await assert.rejects(() => stat(join(legacyDir, 'writer')), { code: 'ENOENT' })
    await assert.rejects(() => stat(join(dataDir, 'state.json')), { code: 'ENOENT' })
    await assert.rejects(() => stat(legacyDir), { code: 'ENOENT' })
    assert.deepEqual((await manager.provider().list({})).map(item => item.name), ['other-user-skill', 'writer'])

    const second = newManager(root)
    assert.deepEqual((await second.list()).map(item => [item.name, item.enabled]), [
      ['checker', false],
      ['other-user-skill', true],
      ['writer', true],
    ])
    await second.setEnabled('checker', true)
    assert.deepEqual((await second.provider().list({})).map(item => item.name), ['checker', 'other-user-skill', 'writer'])
    assert.equal(await stat(join(skillsDir, 'checker', 'SKILL.md')).then(() => true), true)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
