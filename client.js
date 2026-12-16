/**
 * Context lite — browser half.
 *
 * One sidebar entry and one main panel listing tool groups and skills that
 * can be kept out of new sessions. Talks to the host JSON API at /context-lite.
 */

window.__ModuleLoader__.load({
  id: '@local/dsh-context-lite',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const NS = 'context-lite';
    const PANEL_ID = 'context-lite';

    const en = {
      panel: 'Context lite',
      title: 'Context lite',
      subtitle: 'New and open sessions carry only the tool groups and skills you keep. Changes apply to open sessions now and to every new session.',
      refresh: 'Refresh',
      loading: 'Loading…',
      loadError: 'Could not read the context settings.',
      retry: 'Retry',
      groups: 'Tool groups',
      groupsHint: 'Turning a group off removes its tools from the model tool list and clears the matching prompt instructions. Tools DSH binds inside the session layer (CUA) stay declared but are blocked. File reading, file editing, and shell are base groups; keep them on unless you want a read-only or chat-only session.',
      skills: 'Skills',
      skillsHint: 'Unticking a skill hides it from the model skill catalog and blocks the skill tool and /name invocation until re-ticked. When no model-invocable skill is ticked, the skill loader is hidden too. Applies to open sessions and every new one.',
      noSkills: 'No model-invocable skills were found.',
      noGroups: 'No tool groups are available.',
      off: 'Off',
      on: 'On',
      chars: 'chars',
      approx: 'approx.',
      save: 'Save',
      saving: 'Saving…',
      saved: 'Saved. Open sessions use the new selection now.',
      reset: 'Reset to defaults',
      resetting: 'Resetting…',
      resetDone: 'Defaults restored.',
      saveError: 'Could not save the settings.',
      resetError: 'Could not restore the defaults.',
      conflict: 'The settings changed elsewhere. Refresh before editing again.',
      dirty: 'Unsaved changes',
      discard: 'Discard changes',
      residual: 'DSH registers this tool in the session layer, so its binding cannot be removed. Calls are still blocked while the group is off.',
      skillLoaderHidden: 'No model-invocable skill is ticked, so the skill loader is hidden too.',
      toolChars: 'tool chars',
      sectionChars: 'prompt chars',
      'group_computer-use': 'Computer use',
      'group_computer-use_desc': 'Lets the agent drive the desktop. Off clears the CUA instructions and blocks CUA calls.',
      'group_schedules': 'Scheduled tasks',
      'group_schedules_desc': 'Create and edit recurring tasks. Off removes the schedule tools.',
      'group_automation': 'Automation tasks',
      'group_automation_desc': 'Scheduled tasks with their own model and permissions. Off removes the automation tools and their guidance prompt.',
      'group_aecot': 'Red-team tools',
      'group_aecot_desc': 'The aecot_* jailbreak evaluation tools. Off removes them.',
      'group_plugin-manager': 'Plugin manager',
      'group_plugin-manager_desc': 'Install and toggle plugins from the chat. Off removes plugin_manager.',
      'group_team': 'Agent teams',
      'group_team_desc': 'Shared team tasks and the team policy prompt. Off removes the team tools and clears the policy prompt.',
      'group_subagents': 'Subagents',
      'group_subagents_desc': 'Delegate work to other agents and manage them. subagent and subagent_fork launch agents, list_agents lists live agents, send_message and wait_agent talk to them, and list_subagent_models shows available models. Agent Teams and multi-agent workflows need this.',
      'group_planning': 'Planning and goals',
      'group_planning_desc': 'Track long-running goals and task checklists. create_goal, get_goal, and update_goal manage goals; todo_write keeps the todo list. Off removes those planning tools.',
      'group_jobs': 'Background jobs',
      'group_jobs_desc': 'Inspect, wait for, and stop background jobs started from the shell. job_list, job_output, and job_kill cover that. Off hides job management; foreground commands still work.',
      'group_web': 'Web access',
      'group_web_desc': 'Search the web and fetch pages. web_search and web_fetch cover that. Off leaves the agent with local files and its own knowledge.',
      'group_documents': 'Documents and deliverables',
      'group_documents_desc': 'Load the bundled document libraries and present generated files to you. load_workspace_dependencies provides the Python and Node document tools; present adds files to the chat. Off removes both helpers.',
      'group_worktrees': 'Git worktrees',
      'group_worktrees_desc': 'Create and leave a separate Git worktree for isolated work. enter_worktree and exit_worktree cover that. Off removes the worktree tools.',
      'group_interaction': 'User questions',
      'group_interaction_desc': 'Ask you a structured question with choices when a decision needs your input. ask_user_question covers that. Off makes the agent continue with its best guess.',
      'group_file-read': 'File reading',
      'group_file-read_desc': 'Read the workspace and images. read reads files, glob lists paths, grep searches contents, and read_image opens images. This is a base group; keep it on for coding work.',
      'group_file-edit': 'File editing',
      'group_file-edit_desc': 'Create and change files. write, edit, and apply_patch cover different edit styles. This is a base group; off leaves the agent read-only.',
      'group_shell': 'Shell',
      'group_shell_desc': 'Run local commands through pwsh. This is a base group; off stops command execution and script work.',
      groupsCount: 'groups',
      skillsCount: 'skills',
    };

    const zh = {
      panel: '上下文精简',
      title: '上下文精简',
      subtitle: '新会话和当前打开的会话只携带你保留的工具组和技能。改动会立即用于打开的会话，并用于之后的新会话。',
      refresh: '刷新',
      loading: '正在读取…',
      loadError: '读取上下文设置失败。',
      retry: '重试',
      groups: '工具组',
      groupsHint: '关闭工具组会从模型工具列表中移除该组工具，并清空对应的系统提示。DSH 注册在会话自身作用域里的工具（CUA）仍会保留声明，但会被禁止调用。文件读取、文件编辑和命令行是基础工具组，除非你要只读或纯聊天会话，否则建议保持开启。',
      skills: '技能',
      skillsHint: '取消勾选后，该技能会从模型技能目录中消失，skill 工具和 /技能名 调用也会被阻止，直到重新勾选。没有任何模型可调用技能被勾选时，skill 加载工具也会自动隐藏。对打开的会话和新会话都生效。',
      noSkills: '没有找到模型可调用的技能。',
      noGroups: '没有可用的工具组。',
      off: '已关闭',
      on: '已开启',
      chars: '字符',
      approx: '约',
      save: '保存',
      saving: '正在保存…',
      saved: '已保存，打开的会话和新会话都会使用新的选择。',
      reset: '恢复默认',
      resetting: '正在恢复…',
      resetDone: '已恢复默认设置。',
      saveError: '保存失败。',
      resetError: '恢复默认失败。',
      conflict: '设置已在别处更新。请刷新后重新编辑。',
      dirty: '未保存',
      discard: '放弃修改',
      residual: 'DSH 把这个工具注册在会话自身的作用域里，绑定无法移除。关闭期间仍会阻止调用。',
      skillLoaderHidden: '没有勾选任何模型可调用技能，skill 加载工具也会自动隐藏。',
      toolChars: '工具字符',
      sectionChars: '提示字符',
      'group_computer-use': '电脑操作',
      'group_computer-use_desc': '让 Agent 操作桌面。关闭后清空 CUA 的系统提示，并禁止调用 CUA。',
      'group_schedules': '定时任务',
      'group_schedules_desc': '创建和编辑周期任务。关闭后移除定时任务工具。',
      'group_automation': '自动化任务',
      'group_automation_desc': '为定时任务单独指定模型和权限。关闭后移除自动化工具和提示。',
      'group_aecot': '越狱测试工具',
      'group_aecot_desc': 'aecot_* 系列越狱评估工具。关闭后移除。',
      'group_plugin-manager': '插件管理',
      'group_plugin-manager_desc': '在对话中安装和开关插件。关闭后移除 plugin_manager。',
      'group_team': '团队协作',
      'group_team_desc': '共享团队任务与团队策略提示。关闭后移除团队工具并清空策略提示。',
      'group_subagents': '子代理',
      'group_subagents_desc': '把工作委派给其他 Agent 并管理它们。subagent 和 subagent_fork 启动代理，list_agents 列出存活代理，send_message 和 wait_agent 负责发消息和等待，list_subagent_models 列出可用模型。Agent Teams 和多 Agent 流程需要它。',
      'group_planning': '规划与目标',
      'group_planning_desc': '维护长期目标和任务清单。create_goal、get_goal、update_goal 管理目标，todo_write 维护待办清单。关闭后移除这些规划工具。',
      'group_jobs': '后台任务',
      'group_jobs_desc': '查看、等待和中止 shell 启动的后台任务。job_list、job_output、job_kill 覆盖这些操作。关闭后仍能运行前台命令，但无法管理后台任务。',
      'group_web': '网页访问',
      'group_web_desc': '搜索网页和抓取页面。web_search 和 web_fetch 覆盖这些操作。关闭后只能依赖本地文件和模型自身知识。',
      'group_documents': '文档与交付',
      'group_documents_desc': '加载自带的文档依赖库，并把生成的文件展示在对话里。load_workspace_dependencies 提供 Python 与 Node 文档工具，present 把文件加入对话。关闭后这两项辅助都不可用。',
      'group_worktrees': 'Git 工作树',
      'group_worktrees_desc': '创建和退出隔离的 Git 工作树分支。enter_worktree 和 exit_worktree 覆盖这些操作。关闭后移除工作树工具。',
      'group_interaction': '向用户提问',
      'group_interaction_desc': '需要你决定时，用带选项的结构化问题向你提问。ask_user_question 负责这件事。关闭后 Agent 只能按最佳猜测继续。',
      'group_file-read': '文件读取',
      'group_file-read_desc': '读取工作区和图片。read 读文件，glob 列路径，grep 搜内容，read_image 看图片。这是基础工具组，写代码时建议保持开启。',
      'group_file-edit': '文件编辑',
      'group_file-edit_desc': '创建和修改文件。write、edit、apply_patch 对应不同的编辑方式。这是基础工具组，关闭后 Agent 只能读，不能改。',
      'group_shell': '命令行',
      'group_shell_desc': '通过 pwsh 运行本机命令。这是基础工具组，关闭后不能执行命令和脚本。',
      groupsCount: '个工具组',
      skillsCount: '个技能',
    };

    const DICTIONARIES = { en, zh };

    function fallbackTranslate(key) {
      const lang = (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) || '';
      const dictionary = lang.toLowerCase().startsWith('zh') ? zh : en;
      return dictionary[key] ?? key;
    }

    async function requestJson(url, options) {
      const response = await fetch(url, {
        credentials: 'same-origin',
        ...options,
        headers: {
          accept: 'application/json',
          ...(options && options.body ? { 'content-type': 'application/json' } : {}),
          ...(options && options.headers ? options.headers : {}),
        },
      });
      let payload = null;
      try { payload = await response.json(); } catch (_error) { payload = null; }
      if (!response.ok) {
        const message = payload && typeof payload.error === 'string' ? payload.error : '';
        const error = new Error(message || ('HTTP ' + response.status));
        error.status = response.status;
        throw error;
      }
      return payload;
    }

    function checkedState(next, t) {
      if (!next || !next.state || !Array.isArray(next.groups) || !Array.isArray(next.skills)) throw new Error(t('loadError'));
      return next;
    }

    function Icon(props) {
      const size = props && props.size ? props.size : 18;
      return h('svg', {
        width: size, height: size, viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': true, style: { display: 'block' },
      },
        h('path', { d: 'M3 4h14l-5 6v5l-4 2v-7L3 4Z', stroke: 'currentColor', strokeWidth: 1.4, strokeLinejoin: 'round' }));
    }

    const PAGE_CSS = [
      '.cl-page{display:flex;flex-direction:column;width:100%;height:100%;min-width:0;min-height:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:14px;line-height:1.6;container-type:inline-size;overflow:auto;overflow-wrap:anywhere}',
      '.cl-header{flex:none;display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:28px clamp(20px,4vw,48px) 16px;border-bottom:0.5px solid var(--dsw-alias-border-l3)}',
      '.cl-heading h1{margin:0 0 4px;font-size:20px;line-height:28px;font-weight:500}',
      '.cl-sub{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;max-width:720px}',
      '.cl-head-actions{display:flex;flex-wrap:wrap;gap:8px}',
      '.cl-content{flex:1 1 auto;min-width:0;padding:20px clamp(20px,4vw,48px) 40px;display:grid;gap:28px;max-width:920px}',
      '.cl-section h2{margin:0 0 4px;font-size:16px;line-height:24px;font-weight:500}',
      '.cl-section-hint{margin:0 0 12px;color:var(--dsw-alias-label-tertiary);font-size:12px}',
      '.cl-list{display:grid;gap:8px}',
      '.cl-row{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:start;padding:12px 14px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:10px;background:var(--dsw-alias-bg-layer-2)}',
      '.cl-row input[type="checkbox"]{margin-top:4px;width:16px;height:16px;accent-color:var(--dsw-alias-brand-primary)}',
      '.cl-row input[type="checkbox"]:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:1px}',
      '.cl-row-title{font-weight:500;line-height:22px}',
      '.cl-row-desc{display:block;color:var(--dsw-alias-label-secondary);font-size:13px;margin-top:2px}',
      '.cl-row-note{display:block;margin-top:4px;color:var(--dsw-alias-label-tertiary);font-size:12px}',
      '.cl-row-tools{margin-top:4px;color:var(--dsw-alias-label-tertiary);font-size:12px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;overflow-wrap:anywhere}',
      '.cl-row-cost{display:flex;flex-direction:column;align-items:flex-end;gap:4px;text-align:right}',
      '.cl-badge{display:inline-block;padding:0 8px;border-radius:9px;background:var(--dsw-alias-bg-base);border:0.5px solid var(--dsw-alias-border-l3);font-size:11px;line-height:18px;color:var(--dsw-alias-label-secondary)}',
      '.cl-cost{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:20px;white-space:nowrap}',
      '.cl-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}',
      '.cl-btn{height:32px;padding:0 14px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:16px;background:transparent;color:inherit;font:inherit;font-size:13px;cursor:pointer}',
      '.cl-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}',
      '.cl-btn:disabled{color:var(--dsw-alias-label-tertiary);cursor:default}',
      '.cl-btn-primary{background:var(--dsw-alias-brand-primary);border-color:transparent;color:var(--dsw-alias-label-primary-foreground,#fff)}',
      '.cl-notice{margin:12px 0 0;color:var(--dsw-alias-state-success-primary);font-size:12px}',
      '.cl-error{margin:12px 0 0;color:var(--dsw-alias-state-error-primary);font-size:12px}',
      '.cl-warnings{flex:none;max-height:25vh;overflow:auto}',
      '.cl-stale{margin:0;padding:6px clamp(20px,4vw,48px)}',
      '.cl-state{display:flex;flex:1 1 auto;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:48px 20px;text-align:center;color:var(--dsw-alias-label-tertiary)}',
      '@container (max-width:760px){.cl-header{padding:14px 16px;gap:8px}.cl-content{padding:16px}.cl-row{grid-template-columns:auto minmax(0,1fr)}.cl-row-cost{grid-column:2;align-items:flex-start;text-align:left;flex-direction:row;flex-wrap:wrap}}',
    ].join('');

    function groupLabel(group, t) {
      return t('group_' + group.id);
    }

    function groupDesc(group, t) {
      return t('group_' + group.id + '_desc');
    }

    function ContextPage(props) {
      const t = typeof props.t === 'function' ? props.t : fallbackTranslate;
      const [status, setStatus] = React.useState('loading');
      const [error, setError] = React.useState('');
      const [state, setState] = React.useState(null);
      const [disabled, setDisabled] = React.useState([]);
      const [excluded, setExcluded] = React.useState([]);
      const [operation, setOperation] = React.useState('');
      const [notice, setNotice] = React.useState('');
      const [failure, setFailure] = React.useState('');
      const generation = React.useRef(0);
      const busy = !!operation;

      const adopt = React.useCallback((next) => {
        setState(next);
        setDisabled([...next.state.disabled]);
        setExcluded([...next.state.excludedSkills]);
      }, []);

      const reload = React.useCallback(async () => {
        const id = ++generation.current;
        setStatus('loading');
        setError('');
        try {
          const next = checkedState(await requestJson('/context-lite/state'), t);
          if (id !== generation.current) return;
          adopt(next);
          setStatus('ready');
        } catch (cause) {
          if (id !== generation.current) return;
          setStatus('error');
          setError(cause.message);
        }
      }, [t, adopt]);

      React.useEffect(() => {
        reload();
        return () => { generation.current++; };
      }, [reload]);

      const groups = state && Array.isArray(state.groups) ? state.groups : [];
      const skills = state && Array.isArray(state.skills) ? state.skills : [];
      const savedDisabled = state ? state.state.disabled : [];
      const savedExcluded = state ? state.state.excludedSkills : [];
      const dirty = JSON.stringify([...disabled].sort()) !== JSON.stringify([...savedDisabled].sort())
        || JSON.stringify([...excluded].sort()) !== JSON.stringify([...savedExcluded].sort());

      const toggleGroup = (id) => {
        if (busy) return;
        setDisabled(list => list.includes(id) ? list.filter(item => item !== id) : [...list, id]);
        setNotice('');
        setFailure('');
      };

      const toggleSkill = (name) => {
        if (busy) return;
        setExcluded(list => list.includes(name) ? list.filter(item => item !== name) : [...list, name]);
        setNotice('');
        setFailure('');
      };

      const write = (action) => {
        if (!state || pendingWrite || busy) return;
        const reset = action === 'reset';
        const id = ++generation.current;
        setOperation(action);
        setNotice('');
        setFailure('');
        const payload = reset
          ? { expectedUpdatedAt: state.updatedAt }
          : { expectedUpdatedAt: state.updatedAt, disabled, excludedSkills: excluded };
        const request = requestJson('/context-lite/' + action, { method: 'POST', body: JSON.stringify(payload) })
          .then((result) => {
            const next = checkedState(result, t);
            if (id !== generation.current) return;
            adopt(next);
            setStatus('ready');
            setNotice(t(reset ? 'resetDone' : 'saved'));
          })
          .catch((cause) => {
            if (id !== generation.current) return;
            const message = cause.status === 409 ? t('conflict') : (cause.message || '');
            setFailure(t(reset ? 'resetError' : 'saveError') + (message ? ' ' + message : ''));
          })
          .finally(() => {
            pendingWrite = null;
            if (id === generation.current) setOperation('');
          });
        pendingWrite = request;
      };

      const header = h('div', { className: 'cl-header' },
        h('div', { className: 'cl-heading' },
          h('h1', null, t('title')),
          h('p', { className: 'cl-sub' }, t('subtitle'))),
        h('div', { className: 'cl-head-actions' },
          h('button', { type: 'button', className: 'cl-btn', onClick: reload, disabled: status === 'loading' || busy }, t('refresh'))));

      let body = null;
      if (status === 'loading' && state === null) {
        body = h('div', { className: 'cl-state' }, t('loading'));
      } else if (status === 'error' && state === null) {
        body = h('div', { className: 'cl-state' },
          h('p', { className: 'cl-error' }, t('loadError')),
          error ? h('p', { className: 'cl-row-desc' }, error) : null,
          h('button', { type: 'button', className: 'cl-btn', onClick: reload }, t('retry')));
      } else {
        const groupRows = groups.length === 0
          ? h('p', { className: 'cl-row-desc' }, t('noGroups'))
          : h('div', { className: 'cl-list' }, groups.map(group => {
            const on = !disabled.includes(group.id);
            const present = Array.isArray(group.presentTools) ? group.presentTools : [];
            const toolText = (present.length ? present : group.tools).join(' ');
            const partial = Array.isArray(group.residualTools) && group.residualTools.length > 0;
            const costParts = [];
            if (group.approxToolChars) {
              costParts.push(t('approx') + ' ' + group.approxToolChars + ' ' + t('toolChars'));
              if (group.sectionChars) costParts.push('+ ' + group.sectionChars + ' ' + t('sectionChars'));
            } else if (group.sectionChars) {
              costParts.push(t('approx') + ' ' + group.sectionChars + ' ' + t('sectionChars'));
            }
            return h('label', { key: group.id, className: 'cl-row' },
              h('input', {
                type: 'checkbox',
                checked: on,
                disabled: busy,
                'aria-describedby': 'cl-desc-' + group.id,
                onChange: () => toggleGroup(group.id),
              }),
              h('span', null,
                h('span', { className: 'cl-row-title' }, groupLabel(group, t)),
                h('span', { className: 'cl-row-desc', id: 'cl-desc-' + group.id }, ' ' + groupDesc(group, t)),
                partial ? h('span', { className: 'cl-row-note' }, t('residual')) : null,
                toolText ? h('div', { className: 'cl-row-tools' }, toolText) : null),
              h('span', { className: 'cl-row-cost' },
                h('span', { className: 'cl-badge' }, on ? t('on') : t('off')),
                costParts.length ? h('span', { className: 'cl-cost' }, costParts.join(' ')) : null));
          }));

        const skillRows = skills.length === 0
          ? h('p', { className: 'cl-row-desc' }, t('noSkills'))
          : h('div', { className: 'cl-list' }, skills.map(skill => {
            const included = !excluded.includes(skill.name);
            return h('label', { key: skill.name, className: 'cl-row' },
              h('input', {
                type: 'checkbox',
                checked: included,
                disabled: busy,
                onChange: () => toggleSkill(skill.name),
              }),
              h('span', null,
                h('span', { className: 'cl-row-title' }, skill.name),
                h('span', { className: 'cl-row-desc' }, ' ' + (skill.description || ''))),
              h('span', { className: 'cl-row-cost' },
                h('span', { className: 'cl-badge' }, included ? t('on') : t('off')),
                h('span', { className: 'cl-cost' }, t('approx') + ' ' + skill.chars + ' ' + t('chars'))));
          }));

        body = h('div', { className: 'cl-content' },
          h('section', { className: 'cl-section', 'aria-labelledby': 'cl-groups-head' },
            h('h2', { id: 'cl-groups-head' }, t('groups')),
            h('p', { className: 'cl-section-hint' }, t('groupsHint')),
            groupRows),
          h('section', { className: 'cl-section', 'aria-labelledby': 'cl-skills-head' },
            h('h2', { id: 'cl-skills-head' }, t('skills')),
            h('p', { className: 'cl-section-hint' }, t('skillsHint')),
            state && state.skillLoaderHidden ? h('p', { className: 'cl-row-note' }, t('skillLoaderHidden')) : null,
            skillRows),
          h('div', { className: 'cl-actions' },
            h('button', {
              type: 'button',
              className: 'cl-btn cl-btn-primary',
              onClick: () => write('save'),
              disabled: busy || !dirty,
            }, operation === 'save' ? t('saving') : t('save')),
            h('button', {
              type: 'button',
              className: 'cl-btn',
              onClick: () => write('reset'),
              disabled: busy,
            }, operation === 'reset' ? t('resetting') : t('reset'))),
          notice ? h('p', { className: 'cl-notice', role: 'status' }, notice) : null,
          failure ? h('p', { className: 'cl-error', role: 'alert' }, failure) : null,
          dirty ? h('p', { className: 'cl-row-desc' }, t('dirty')) : null);
      }

      const warnings = state && Array.isArray(state.warnings) ? [...state.warnings] : [];
      if (status === 'error' && state) warnings.push(t('loadError') + ' ' + error);

      return h('div', { className: 'cl-page' },
        h('style', null, PAGE_CSS),
        header,
        warnings.length ? h('div', { className: 'cl-warnings', role: 'alert' },
          warnings.map((text, key) => h('p', { key, className: 'cl-error cl-stale' }, text))) : null,
        body);
    }

    let pendingWrite = null;

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, DICTIONARIES), 'context-lite: dictionaries');
      const t = ctx.locale.bind(NS);

      ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 12,
        locale: NS,
        label: () => t('panel'),
      }, Icon)), 'context-lite: sidebar entry');

      ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: PANEL_ID,
        locale: NS,
      }, ContextPage)), 'context-lite: page');
    }

    return {
      inject: ['slots', 'locale', 'layout'],
      apply,
    };
  },
});