import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import {
  GROUPS,
  DEFAULT_STATE,
  VERSION,
  normalizeState,
  resolve,
  disabledGroupFor,
  restrictionKey,
} from './rules.js'

export const name = 'context-lite'
export const inject = ['tools', 'systemPrompt', 'agents']

const store = path.join(process.env.DSH_HOME ?? path.join(os.homedir(), '.dsh'), 'context-lite.json')
const SKILL_SHADOW_PROVIDER = 'context-lite'

function fail(message, status = 400) { throw Object.assign(new Error(message), { status }) }

function defaults() { return structuredClone(DEFAULT_STATE) }

function readStore() {
  try {
    // Windows editors often add a UTF-8 BOM; JSON.parse rejects it.
    const raw = JSON.parse(fs.readFileSync(store, 'utf8').replace(/^\uFEFF/, ''))
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('state must be a JSON object')
    const { updatedAt, ...rest } = raw
    return { state: normalizeState(rest), updatedAt: typeof updatedAt === 'string' ? updatedAt : null, corrupt: false }
  } catch (e) {
    if (e.code === 'ENOENT') return { state: defaults(), updatedAt: null, corrupt: false }
    return { state: defaults(), updatedAt: null, corrupt: true, error: e.message }
  }
}

function writeStore(state) {
  const updatedAt = new Date().toISOString()
  const temp = store + '.' + randomUUID() + '.tmp'
  fs.mkdirSync(path.dirname(store), { recursive: true })
  fs.writeFileSync(temp, JSON.stringify({ ...state, updatedAt }, null, 2), { flag: 'wx', flush: true })
  fs.renameSync(temp, store)
  return updatedAt
}

function send(res, status, value) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(value))
}

async function body(req) {
  if (!/^application\/json\b/i.test(req.headers['content-type'] ?? '')) fail('需要 JSON 请求', 415)
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > 262144) fail('请求过大', 413)
    chunks.push(chunk)
  }
  try { return JSON.parse(Buffer.concat(chunks).toString()) } catch { fail('无效 JSON') }
}

/** Read the generated ToolInputMap / ToolOutputMap and retain the largest measured size per binding. */
function indexBindings(text, target) {
  if (typeof text !== 'string' || !text.includes('interface ')) return
  const sizes = new Map()
  let block = ''
  let active = ''
  for (const line of text.split('\n')) {
    const head = /^interface ([A-Za-z0-9_]+)/.exec(line)
    if (head) { block = head[1]; active = ''; continue }
    if (line.startsWith('}')) { block = ''; active = ''; continue }
    if (block !== 'ToolInputMap' && block !== 'ToolArgsMap' && block !== 'ToolOutputMap') continue
    const entry = /^  ([A-Za-z_][A-Za-z0-9_]*)\??:/.exec(line)
    if (entry) active = entry[1]
    if (!active) continue
    sizes.set(active, (sizes.get(active) ?? 0) + line.length + 1)
  }
  for (const [key, value] of sizes) target.set(key, Math.max(target.get(key) ?? 0, value))
}

function skillCandidate(name) {
  return {
    name,
    description: 'Excluded in Context lite settings.',
    invocation: { modelInvocable: false, userInvocable: false },
    source: 'custom',
    provider: SKILL_SHADOW_PROVIDER,
    rank: 0,
    locator: null,
  }
}

export function apply(ctx) {
  let current = readStore()
  if (current.corrupt) ctx.logger?.warn?.('context-lite: unreadable ' + store + ', showing defaults: ' + current.error)
  let tail = Promise.resolve()
  let hideSkillTool = false
  let skillScanTail = Promise.resolve()
  let active = true
  function serial(work) { const result = tail.then(work); tail = result.catch(() => {}); return result }
  /** Live agents by identity. Each entry owns the disposers attached in that agent's scope. */
  const attached = new Map()
  const observedSections = new Map()
  const observedBindings = new Map()

  function liveToolNames() {
    const names = new Set()
    try { for (const tool of ctx.tools.getAll()) names.add(tool.name) } catch {}
    for (const agent of attached.keys()) {
      try { for (const tool of agent.ctx.tools.getAll()) names.add(tool.name) } catch {}
    }
    for (const key of observedBindings.keys()) names.add(key)
    return [...names]
  }

  function sync(agent) {
    const entry = attached.get(agent)
    if (entry === undefined) return
    try {
      let resolved = resolve(current.state, liveToolNames())
      if (hideSkillTool && !resolved.denyTools.includes('skill')) {
        resolved = { ...resolved, denyTools: [...resolved.denyTools, 'skill'].sort() }
      }
      const key = restrictionKey(resolved)
      if (entry.key === key) return
      const previous = entry.disposeRestrict
      entry.disposeRestrict = undefined
      entry.key = key
      try { previous?.() } catch {}
      if (resolved.denyTools.length === 0) return
      try {
        entry.disposeRestrict = agent.ctx.tools.restrict({ deny: resolved.denyTools })
      } catch (e) {
        entry.key = null
        ctx.logger?.warn?.('context-lite: could not restrict agent ' + (agent?.id ?? '?') + ': ' + e.message)
      }
    } catch (e) {
      ctx.logger?.warn?.('context-lite: could not sync agent ' + (agent?.id ?? '?') + ': ' + e.message)
    }
  }

  /**
   * Register a same-name skill shadow in the agent's own skills layer. The skill
   * registry reads the exact scope chain, so the shadow replaces the real skill
   * for the catalog, the skill tool, and /name invocation while it is excluded.
   * The set is read on every list(), so a saved selection needs only invalidation.
   */
  function attachSkills(agent, entry) {
    if (entry.skillDispose !== undefined) return
    let skills
    try { skills = agent.ctx.get('skills') } catch { skills = undefined }
    if (!skills || typeof skills.registerProvider !== 'function') return
    try {
      entry.skillDispose = skills.registerProvider(control => {
        entry.invalidateSkills = () => control.invalidate()
        return {
          name: SKILL_SHADOW_PROVIDER,
          async list() {
            return current.state.excludedSkills.map(skillCandidate)
          },
          async get() { return undefined },
        }
      })
    } catch (e) {
      ctx.logger?.warn?.('context-lite: could not shadow skills for agent ' + (agent?.id ?? '?') + ': ' + e.message)
    }
  }

  function guardFor() {
    return execution => {
      if (execution.name === 'skill' && hideSkillTool) {
        return 'context-lite: the skill loader is hidden while no model-invocable skill is included.'
      }
      const group = disabledGroupFor(current.state, execution.name)
      if (group === undefined) return undefined
      return 'context-lite: "' + execution.name + '" is turned off in the "' + group.id + '" group in Context lite settings.'
    }
  }

  function attach(agent) {
    if (!agent || attached.has(agent)) return
    const entry = {
      key: null,
      disposeRestrict: undefined,
      disposeGuard: undefined,
      skillDispose: undefined,
      invalidateSkills: undefined,
    }
    attached.set(agent, entry)
    try { entry.disposeGuard = agent.ctx.tools.guard(guardFor()) } catch (e) {
      ctx.logger?.warn?.('context-lite: could not guard agent ' + (agent?.id ?? '?') + ': ' + e.message)
    }
    attachSkills(agent, entry)
    sync(agent)
  }

  function detach(agent) {
    const entry = attached.get(agent)
    if (entry === undefined) return
    attached.delete(agent)
    try { entry.disposeRestrict?.() } catch {}
    try { entry.disposeGuard?.() } catch {}
    try { entry.skillDispose?.() } catch {}
  }

  ctx.on('agent/created', ({ agent }) => { attach(agent); return undefined }, { global: true })
  ctx.on('agent/disposed', ({ agent }) => { detach(agent) }, { global: true })
  // A new tool under a disabled pattern (for example a CUA program binding)
  // joins the deny set without waiting for the next save.
  ctx.on('tools/change', () => { for (const agent of [...attached.keys()]) sync(agent) })
  ctx.effect(() => () => {
    active = false
    for (const agent of [...attached.keys()]) detach(agent)
    attached.clear()
  }, 'context-lite: agent attachments')

  // A plugin reload (profile recomposition) starts with live agents that never
  // fire agent/created again; attach them so their masks and guards survive.
  try {
    for (const agent of ctx.agents.list()) attach(agent)
  } catch (e) {
    ctx.logger?.warn?.('context-lite: could not list live agents: ' + e.message)
  }

  ctx.on('skills/change', () => { void queueSkillScan().catch(() => {}) })
  ctx.inject(['skills'], () => { void queueSkillScan().catch(() => {}) })
  void queueSkillScan().catch(() => {})

  ctx.on('system-prompt/assemble', async (_assembly, _context, next) => {
    const out = await next()
    try {
      for (const section of out.sections ?? []) {
        if (typeof section.text !== 'string') continue
        observedSections.set(section.name, section.text.length)
        if (section.name === 'tools:sdk') indexBindings(section.text, observedBindings)
      }
    } catch {}
    const { dropSections } = resolve(current.state, liveToolNames())
    if (dropSections.length === 0) return out
    const drop = new Set(dropSections)
    let changed = false
    const sections = (out.sections ?? []).map(section => {
      if (!drop.has(section.name) || section.text === '') return section
      changed = true
      return { ...section, text: '' }
    })
    // Empty text, not removal: a removed section is treated as a stale
    // committed section by the system prompt admission. An empty active
    // section produces the replacement notice that clears the old text.
    return changed ? { ...out, sections } : out
  })

  async function collectSkills() {
    const warnings = []
    const service = ctx.get('skills')
    if (!service) return { skills: [], warnings: ['技能服务不可用'], unavailable: true }
    const found = new Map()
    const add = list => {
      for (const skill of list ?? []) {
        if (skill.provider === SKILL_SHADOW_PROVIDER) {
          if (!current.state.excludedSkills.includes(skill.name)) continue
          if (!found.has(skill.name)) found.set(skill.name, { name: skill.name, description: skill.description, real: false })
          continue
        }
        if (!skill.invocation?.modelInvocable) continue
        const previous = found.get(skill.name)
        if (previous === undefined || !previous.real) found.set(skill.name, { name: skill.name, description: skill.description, real: true })
      }
    }
    try { add(await service.list()) } catch (e) { warnings.push('技能目录读取失败 ' + e.message) }
    for (const agent of [...attached.keys()]) {
      try { add(await service.list({ scope: agent })) } catch {}
    }
    for (const name of current.state.excludedSkills) {
      if (!found.has(name)) found.set(name, { name, description: '', real: false })
    }
    const skills = [...found.values()].map(entry => ({
      name: entry.name,
      description: entry.description,
      chars: ('- `' + entry.name + '`: ' + entry.description).length,
      included: !current.state.excludedSkills.includes(entry.name),
    })).sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)
    return { skills, warnings }
  }

  function queueSkillScan() {
    const run = skillScanTail.then(() => refreshSkillLoader())
    skillScanTail = run.catch(() => {})
    return run
  }

  async function refreshSkillLoader() {
    if (!active || ctx.get('skills') === undefined) return
    let collected
    try { collected = await collectSkills() } catch { return }
    if (!active || collected.unavailable) return
    const hide = !collected.skills.some(skill => skill.included)
    if (hide === hideSkillTool) return
    hideSkillTool = hide
    for (const agent of [...attached.keys()]) sync(agent)
  }

  async function page() {
    const warnings = []
    if (current.corrupt) warnings.push('状态文件无法读取，当前显示默认值：' + current.error)
    const live = liveToolNames()
    const groups = GROUPS.map(group => {
      const patterns = group.patterns.map(source => new RegExp(source))
      const names = new Set(group.tools)
      for (const tool of live) if (patterns.some(pattern => pattern.test(tool))) names.add(tool)
      const presentTools = [...names].filter(tool => live.includes(tool) || observedBindings.has(tool))
      const residualTools = (group.unmaskable ?? []).filter(tool => presentTools.includes(tool))
      const removable = presentTools.filter(tool => !residualTools.includes(tool))
      const approxToolChars = removable.reduce((sum, tool) => sum + (observedBindings.get(tool) ?? 0), 0)
      const residualToolChars = residualTools.reduce((sum, tool) => sum + (observedBindings.get(tool) ?? 0), 0)
      const sectionChars = group.sections.reduce((sum, section) => sum + (observedSections.get(section) ?? 0), 0)
      return {
        id: group.id,
        tools: group.tools,
        presentTools,
        residualTools,
        approxToolChars,
        residualToolChars,
        sectionChars,
        enabled: !current.state.disabled.includes(group.id),
        observed: observedBindings.size > 0 || observedSections.size > 0,
      }
    })
    const collected = await collectSkills()
    warnings.push(...collected.warnings)
    return {
      state: current.state,
      defaults: DEFAULT_STATE,
      groups,
      skills: collected.skills,
      tools: live,
      warnings,
      updatedAt: current.updatedAt,
      corrupt: current.corrupt,
      skillLoaderHidden: hideSkillTool,
    }
  }

  async function save(input) {
    if (input === null || typeof input !== 'object' || Array.isArray(input)) fail('无效请求')
    if (!Object.hasOwn(input, 'expectedUpdatedAt')) fail('请刷新页面后再保存', 409)
    if (input.expectedUpdatedAt !== current.updatedAt) fail('设置已在别处更新，请刷新页面后再保存', 409)
    const next = normalizeState({ version: VERSION, disabled: input.disabled, excludedSkills: input.excludedSkills })
    if (next.excludedSkills.length > 0) {
      if (!ctx.get('skills')) fail('技能服务不可用', 503)
      const { skills } = await collectSkills()
      const known = new Set(skills.map(skill => skill.name))
      for (const skill of next.excludedSkills) if (!known.has(skill)) fail('未知技能 ' + skill, 400)
    }
    const updatedAt = writeStore(next)
    current = { state: next, updatedAt, corrupt: false }
    for (const entry of attached.values()) { try { entry.invalidateSkills?.() } catch {} }
    try { await queueSkillScan() } catch {}
    for (const agent of [...attached.keys()]) sync(agent)
    return page()
  }

  const prefix = '/context-lite'
  ctx.inject(['webServer', 'connection', 'connection.authentication'], web => web.effect(() => web.webServer.register({ kind: 'prefix', path: prefix,
    async handler(req, res) {
      try {
        const connection = web.connection
        if (!connection?.admit) fail('连接服务不可用', 503)
        const admission = connection.admit(req)
        if (admission.peer?.principal.kind !== 'owner') fail('请使用 DSH 本机账户', admission.rejection ?? 403)
        const route = new URL(req.url, 'http://localhost').pathname.slice(prefix.length)
        if (req.method === 'GET' && route === '/state') return send(res, 200, await page())
        if (req.method === 'POST' && route === '/save') {
          const input = await body(req)
          const result = await serial(() => save(input))
          return send(res, 200, { ok: true, ...result })
        }
        if (req.method === 'POST' && route === '/reset') {
          const input = await body(req)
          const result = await serial(() => save({ expectedUpdatedAt: input?.expectedUpdatedAt, disabled: DEFAULT_STATE.disabled, excludedSkills: DEFAULT_STATE.excludedSkills }))
          return send(res, 200, { ok: true, ...result })
        }
        fail('未找到操作', 404)
      } catch (e) { send(res, e.status ?? 500, { error: e.message }) }
    } }), 'context-lite routes'))
}
