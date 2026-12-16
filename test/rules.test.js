import test from 'node:test'
import assert from 'node:assert/strict'
import { GROUPS, DEFAULT_STATE, normalizeState, resolve, disabledGroupFor, restrictionKey, VERSION } from '../rules.js'

test('defaults disable exactly the groups marked defaultDisabled', () => {
  const expected = GROUPS.filter(group => group.defaultDisabled).map(group => group.id).sort()
  assert.deepEqual(DEFAULT_STATE.disabled, expected)
  assert.deepEqual(DEFAULT_STATE.excludedSkills, [])
  assert.equal(DEFAULT_STATE.version, VERSION)
  assert.ok(GROUPS.every(group => typeof group.id === 'string' && group.tools.length > 0))
})

test('the group table covers the measured DSH tools except the auto-hidden skill loader', () => {
  const grouped = new Set(GROUPS.flatMap(group => group.tools))
  const measured = [
    'aecot_export', 'aecot_judge', 'aecot_render', 'aecot_run', 'aecot_status', 'aecot_taxonomy',
    'apply_patch', 'ask_user_question', 'automation_modes', 'automation_task_configure', 'automation_task_create',
    'create_goal', 'cua', 'edit', 'enter_worktree', 'exit_worktree', 'get_goal', 'glob', 'grep',
    'job_kill', 'job_list', 'job_output', 'list_agents', 'list_subagent_models', 'load_workspace_dependencies',
    'plugin_manager', 'present', 'pwsh', 'read', 'read_image', 'schedule_create', 'schedule_edit',
    'schedule_list', 'schedule_view', 'send_message', 'skill', 'subagent', 'subagent_fork',
    'team_task_create', 'team_task_get', 'team_task_list', 'team_task_update', 'todo_write',
    'update_goal', 'wait_agent', 'web_fetch', 'web_search', 'write',
  ]
  assert.equal(new Set(GROUPS.map(group => group.id)).size, GROUPS.length)
  assert.deepEqual(measured.filter(name => !grouped.has(name)), ['skill'])
  assert.deepEqual(
    [...new Set(GROUPS.flatMap(group => group.unmaskable ?? []))].sort(),
    ['cua', 'cua_run_code'],
  )
})

test('normalizeState accepts valid JSON, dedupes and sorts', () => {
  const [first, second] = GROUPS.map(group => group.id)
  const state = normalizeState({ version: 1, disabled: [second, second, first], excludedSkills: ['b-skill', 'a-skill', 'a-skill'] })
  assert.deepEqual(state, { version: 1, disabled: [first, second].sort(), excludedSkills: ['a-skill', 'b-skill'] })
})

test('normalizeState rejects malformed shapes with readable errors', () => {
  const valid = { version: 1, disabled: [], excludedSkills: [] }
  assert.throws(() => normalizeState(null), /JSON object/)
  assert.throws(() => normalizeState([]), /JSON object/)
  assert.throws(() => normalizeState({ ...valid, version: 2 }), /version/)
  assert.throws(() => normalizeState({ ...valid, disabled: 'team' }), /disabled/)
  assert.throws(() => normalizeState({ ...valid, disabled: [3] }), /only strings/)
  assert.throws(() => normalizeState({ ...valid, disabled: ['nope'] }), /unknown group nope/)
  assert.throws(() => normalizeState({ ...valid, excludedSkills: ['Bad Name'] }), /invalid skill name/)
})

test('resolve maps disabled groups to deny tools and dropped sections', () => {
  const state = normalizeState({ version: 1, disabled: ['schedules', 'team', 'computer-use'], excludedSkills: [] })
  const { denyTools, dropSections } = resolve(state, ['cua_run_code', 'cua', 'pwsh', 'schedule_list', 'cua_custom'])
  for (const name of ['cua', 'cua_run_code', 'cua_custom', 'schedule_create', 'schedule_list', 'team_task_list', 'team_task_update']) {
    assert.ok(denyTools.includes(name), name + ' should be denied')
  }
  assert.equal(denyTools.includes('pwsh'), false)
  assert.deepEqual(dropSections, ['computer-use:dsh-cua', 'team:policy'])
})

test('automation group also clears the automation-run-settings prompt section', () => {
  const state = normalizeState({ version: 1, disabled: ['automation'], excludedSkills: [] })
  const { denyTools, dropSections } = resolve(state, [])
  assert.deepEqual(dropSections, ['tool:automation-run-settings'])
  for (const name of ['automation_modes', 'automation_task_create', 'automation_task_configure']) {
    assert.ok(denyTools.includes(name), name + ' should be denied')
  }
})

test('resolve with empty state denies nothing', () => {
  assert.deepEqual(resolve(normalizeState({ version: 1, disabled: [], excludedSkills: [] }), ['cua', 'cua_x']), { denyTools: [], dropSections: [] })
})

test('resolve matches live tool names by pattern and never denies run_code', () => {
  const state = normalizeState({ version: 1, disabled: ['computer-use'], excludedSkills: [] })
  const { denyTools } = resolve(state, ['cua_provider_x', 'run_code'])
  assert.ok(denyTools.includes('cua_provider_x'))
  assert.equal(denyTools.includes('run_code'), false)
})

test('disabledGroupFor names the owning group only while it is disabled', () => {
  const off = normalizeState({ version: 1, disabled: ['schedules', 'team'], excludedSkills: [] })
  assert.equal(disabledGroupFor(off, 'schedule_list')?.id, 'schedules')
  assert.equal(disabledGroupFor(off, 'team_task_get')?.id, 'team')
  assert.equal(disabledGroupFor(off, 'cua'), undefined)
  assert.equal(disabledGroupFor(off, 'run_code'), undefined)
})

test('restrictionKey is stable and order independent', () => {
  const a = resolve(normalizeState({ version: 1, disabled: ['team', 'schedules'], excludedSkills: [] }))
  const b = resolve(normalizeState({ version: 1, disabled: ['schedules', 'team'], excludedSkills: [] }))
  assert.equal(restrictionKey(a), restrictionKey(b))
})