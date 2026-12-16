// Pure rule table for context-lite. No DSH imports.
export const VERSION = 1

export const SKILL_NAME = /^[a-z0-9][a-z0-9-]*$/

/**
 * One table is the domain model. The names match the tools this install offers
 * (DSH 0.3.0-rc.2: 48 tools). These groups cover all of them except the skill
 * loader, which index.js hides automatically when no skill is included.
 * `unmaskable` lists tools DSH registers in the Agent's own tool layer, which
 * tools.restrict() cannot hide; the plugin guards their calls and clears their
 * prompt guidance instead.
 */
export const GROUPS = [
  {
    id: 'computer-use',
    tools: ['cua', 'cua_run_code'],
    patterns: ['^cua_'],
    sections: ['computer-use:dsh-cua'],
    defaultDisabled: true,
    unmaskable: ['cua', 'cua_run_code'],
  },
  { id: 'schedules', tools: ['schedule_create', 'schedule_edit', 'schedule_list', 'schedule_view'], patterns: [], sections: [], defaultDisabled: true },
  { id: 'automation', tools: ['automation_modes', 'automation_task_create', 'automation_task_configure'], patterns: [], sections: ['tool:automation-run-settings'], defaultDisabled: true },
  { id: 'aecot', tools: ['aecot_export', 'aecot_judge', 'aecot_render', 'aecot_run', 'aecot_status', 'aecot_taxonomy'], patterns: [], sections: [], defaultDisabled: true },
  { id: 'plugin-manager', tools: ['plugin_manager'], patterns: [], sections: [], defaultDisabled: true },
  { id: 'team', tools: ['team_task_create', 'team_task_get', 'team_task_list', 'team_task_update'], patterns: [], sections: ['team:policy'], defaultDisabled: false },
  { id: 'subagents', tools: ['subagent', 'subagent_fork', 'list_agents', 'send_message', 'wait_agent', 'list_subagent_models'], patterns: [], sections: [], defaultDisabled: false },
  { id: 'planning', tools: ['create_goal', 'get_goal', 'update_goal', 'todo_write'], patterns: [], sections: [], defaultDisabled: false },
  { id: 'jobs', tools: ['job_list', 'job_kill', 'job_output'], patterns: [], sections: [], defaultDisabled: false },
  { id: 'web', tools: ['web_search', 'web_fetch'], patterns: [], sections: [], defaultDisabled: false },
  { id: 'documents', tools: ['present', 'load_workspace_dependencies'], patterns: [], sections: [], defaultDisabled: false },
  { id: 'worktrees', tools: ['enter_worktree', 'exit_worktree'], patterns: [], sections: [], defaultDisabled: false },
  { id: 'interaction', tools: ['ask_user_question'], patterns: [], sections: [], defaultDisabled: false },
  { id: 'file-read', tools: ['read', 'glob', 'grep', 'read_image'], patterns: [], sections: [], defaultDisabled: false },
  { id: 'file-edit', tools: ['write', 'edit', 'apply_patch'], patterns: [], sections: [], defaultDisabled: false },
  { id: 'shell', tools: ['pwsh'], patterns: [], sections: [], defaultDisabled: false },
]

export const GROUP_IDS = GROUPS.map(group => group.id)

export const DEFAULT_STATE = Object.freeze({
  version: VERSION,
  disabled: GROUPS.filter(group => group.defaultDisabled).map(group => group.id).sort(),
  excludedSkills: [],
})

function stringList(value, label) {
  if (!Array.isArray(value)) throw new Error(label + ' must be an array of strings')
  for (const item of value) if (typeof item !== 'string') throw new Error(label + ' must contain only strings')
  return [...new Set(value)].sort()
}

/** Validate untrusted JSON at the single boundary and return a fresh normalized state. */
export function normalizeState(raw) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('state must be a JSON object')
  if (raw.version !== VERSION) throw new Error('unsupported state version ' + String(raw.version))
  const disabled = stringList(raw.disabled, 'disabled')
  for (const id of disabled) if (!GROUP_IDS.includes(id)) throw new Error('unknown group ' + id)
  const excludedSkills = stringList(raw.excludedSkills, 'excludedSkills')
  for (const name of excludedSkills) if (!SKILL_NAME.test(name)) throw new Error('invalid skill name ' + name)
  return { version: VERSION, disabled, excludedSkills }
}

/** Map a normalized state onto concrete tool names and prompt section names. */
export function resolve(state, liveToolNames = []) {
  const live = Array.isArray(liveToolNames) ? liveToolNames : []
  const deny = new Set()
  const drop = new Set()
  for (const group of GROUPS) {
    if (!state.disabled.includes(group.id)) continue
    for (const tool of group.tools) deny.add(tool)
    for (const source of group.patterns) {
      const pattern = new RegExp(source)
      for (const name of [...live, ...group.tools]) if (pattern.test(name)) deny.add(name)
    }
    for (const section of group.sections) drop.add(section)
  }
  deny.delete('run_code')
  return { denyTools: [...deny].sort(), dropSections: [...drop].sort() }
}

/** The disabled group that owns a tool name, if any. */
export function disabledGroupFor(state, toolName) {
  if (toolName === 'run_code') return undefined
  return GROUPS.find(group => {
    if (!state.disabled.includes(group.id)) return false
    if (group.tools.includes(toolName)) return true
    return group.patterns.some(source => new RegExp(source).test(toolName))
  })
}

/** Stable identity for an agent's applied restriction. */
export function restrictionKey(resolved) {
  return resolved.denyTools.join(',')
}