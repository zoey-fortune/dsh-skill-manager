/**
 * dsh-skill-manager — Host half.
 *
 * Stores imported skills in DSH's standard user skills root (~/.dsh/skills),
 * manages every skill in that root, and exposes list/toggle/delete operations
 * to the Plugins page. Enabled skills are also contributed through the global
 * DSH Skill Registry for presets without a filesystem skill provider.
 */
import { resolve } from 'node:path'
import { MAX_IMPORT_TOTAL_BYTES } from './lib/zip.js'
import { SkillManager, SkillManagerError, resolveDefaultDataDir } from './lib/skill-manager.js'

export const name = 'dsh-skill-manager'
export const inject = ['skills']

export const API_BASE = '/dsh-skill-manager/api'
export const API_PATHS = Object.freeze({
  list: `${API_BASE}/list`,
  detail: `${API_BASE}/detail`,
  import: `${API_BASE}/import`,
  toggle: `${API_BASE}/toggle`,
  delete: `${API_BASE}/delete`,
})

const MAX_IMPORT_BODY_BYTES = Math.ceil(MAX_IMPORT_TOTAL_BYTES * 4 / 3) + 4 * 1024 * 1024
const MAX_SMALL_BODY_BYTES = 64 * 1024

const APP_SCHEMES = new Set(['dsh-app:', 'dsh-desktop:'])

function messageOf(error) {
  return error instanceof Error ? error.message : String(error)
}

function allowedOrigin(request) {
  const origin = String(request.headers.origin ?? '').trim()
  const site = String(request.headers['sec-fetch-site'] ?? '').toLowerCase()
  if (origin === '') return site !== 'cross-site' && site !== 'same-site'
  if (origin === 'null') return false
  try {
    const parsed = new URL(origin)
    if (APP_SCHEMES.has(parsed.protocol)) return true
    return parsed.host.toLowerCase() === String(request.headers.host ?? '').trim().toLowerCase()
  } catch {
    return false
  }
}

/**
 * Read a bounded JSON body. The request is drained rather than destroyed on
 * overflow so the caller still receives a useful JSON error response.
 */
function readJsonBody(request, limit) {
  return new Promise((resolvePromise, rejectPromise) => {
    const chunks = []
    let size = 0
    let settled = false

    const finish = (error, value) => {
      if (settled) return
      settled = true
      request.off('data', onData)
      request.off('end', onEnd)
      request.off('error', onError)
      request.off('aborted', onAborted)
      if (error !== undefined) rejectPromise(error)
      else resolvePromise(value)
    }
    const fail = (error) => {
      request.resume()
      finish(error)
    }
    const onData = (chunk) => {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk))
      size += buffer.length
      if (size > limit) {
        fail(new SkillManagerError('request_too_large', '请求内容过大', 413))
        return
      }
      chunks.push(buffer)
    }
    const onEnd = () => {
      const text = Buffer.concat(chunks).toString('utf8')
      if (text.trim() === '') {
        finish(undefined, {})
        return
      }
      try {
        const value = JSON.parse(text)
        if (typeof value !== 'object' || value === null || Array.isArray(value)) {
          finish(new SkillManagerError('invalid_request', '请求体必须是 JSON 对象', 400))
          return
        }
        finish(undefined, value)
      } catch {
        finish(new SkillManagerError('invalid_request', '请求体不是有效的 JSON', 400))
      }
    }
    const onError = () => finish(new SkillManagerError('invalid_request', '读取请求体失败', 400))
    const onAborted = () => finish(new SkillManagerError('request_aborted', '请求已取消', 499))

    request.on('data', onData)
    request.on('end', onEnd)
    request.on('error', onError)
    request.on('aborted', onAborted)
  })
}

function sendJson(response, status, body, extraHeaders = {}) {
  if (response.writableEnded || response.destroyed) return
  const payload = JSON.stringify(body)
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...extraHeaders,
  })
  response.end(payload)
}

function sendError(response, error, logger) {
  if (error instanceof SkillManagerError) {
    sendJson(response, error.status, { ok: false, code: error.code, message: error.message })
    return
  }
  logger?.warn?.(`[dsh-skill-manager] request failed: ${messageOf(error)}`)
  sendJson(response, 500, { ok: false, code: 'internal', message: '操作失败，请稍后重试' })
}

function methodGuard(request, response, allowed) {
  if (request.method === allowed) return true
  sendJson(response, 405, { ok: false, code: 'method_not_allowed', message: `仅支持 ${allowed}` }, { allow: allowed })
  return false
}

function assertJsonRequest(request) {
  const type = String(request.headers['content-type'] ?? '').toLowerCase().split(';', 1)[0].trim()
  if (type !== 'application/json') {
    throw new SkillManagerError('unsupported_media_type', '请求必须使用 application/json', 415)
  }
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {{ dataDir?: string }} [config]
 */
export function apply(ctx, config = {}) {
  const logger = ctx.logger ?? console
  const configured = typeof config?.dataDir === 'string' && config.dataDir.trim() !== ''
    ? resolve(config.dataDir)
    : resolveDefaultDataDir()
  const manager = new SkillManager({ dataDir: configured, logger })
  void manager.ensureReady().catch((error) => {
    logger.warn?.(`[dsh-skill-manager] skill storage initialization failed: ${messageOf(error)}`)
  })

  ctx.effect(() => ctx.skills.registerProvider((control) => {
    manager.setInvalidator(() => control.invalidate())
    return manager.provider()
  }), 'dsh-skill-manager: global skill provider')

  ctx.inject(['webServer'], (webCtx) => {
    const register = (path, method, limit, operation) => {
      const handler = async (request, response, peer) => {
        try {
          if (peer?.signal?.aborted) {
            sendJson(response, 401, { ok: false, code: 'unauthorized', message: '登录状态已失效' })
            return
          }
          if (!allowedOrigin(request)) {
            sendJson(response, 403, { ok: false, code: 'forbidden', message: '已拒绝跨来源请求' })
            return
          }
          if (!methodGuard(request, response, method)) return
          let payload
          if (method === 'POST') {
            assertJsonRequest(request)
            payload = await readJsonBody(request, limit)
          }
          const result = await operation(payload)
          sendJson(response, 200, { ok: true, ...result })
        } catch (error) {
          sendError(response, error, logger)
        }
      }
      webCtx.effect(() => webCtx.webServer.register({
        kind: 'exact',
        path,
        auth: 'required',
        handler,
      }, `dsh-skill-manager: ${path}`), `dsh-skill-manager: ${path} route`)
    }

    register(API_PATHS.list, 'GET', MAX_SMALL_BODY_BYTES, async () => ({ skills: await manager.list() }))
    register(API_PATHS.detail, 'POST', MAX_SMALL_BODY_BYTES, async (payload) => await manager.detail(payload?.name))
    register(API_PATHS.import, 'POST', MAX_IMPORT_BODY_BYTES, async (payload) => {
      const outcome = await manager.importPayload(payload)
      return { ...outcome, skills: await manager.list() }
    })
    register(API_PATHS.toggle, 'POST', MAX_SMALL_BODY_BYTES, async (payload) => {
      await manager.setEnabled(payload?.name, payload?.enabled)
      return { skills: await manager.list() }
    })
    register(API_PATHS.delete, 'POST', MAX_SMALL_BODY_BYTES, async (payload) => {
      await manager.remove(payload?.name)
      return { skills: await manager.list() }
    })
  })
}

export { SkillManager, SkillManagerError } from './lib/skill-manager.js'
export { parseSkillDefinition, parseFrontmatter, isSkillName } from './lib/frontmatter.js'
export { readZip } from './lib/zip.js'
