# context-lite

DSH 插件。新会话和当前打开的会话只加载你保留的工具组和技能，其余工具从模型工具列表里移除，相关提示也一起清空。

![icon](icon.svg)

## 使用

安装后在侧栏打开「上下文精简」，勾选要保留的工具组和技能，点保存。面板里每个工具组和技能都会显示用途说明和大约字符数。

默认关闭：电脑操作、定时任务、自动化任务、越狱测试工具、插件管理。其余工具组和全部技能默认开启。

## 安装

下载并解压仓库，在 DSH 的「插件」页选择「添加插件」，选中包含 `package.json` 的本目录。保留该目录供本地安装加载。

仓库地址：<https://github.com/xiaofang1998/dsh-context-lite>

已收录到 [DSH Plugin Market](https://dsh-plugin.market/plugin/xiaofang1998/dsh-context-lite)（独立社区插件市场）。仓库已加 `dsh-plugin` topic。

依赖 DSH 0.3.0-rc.2 的工具层、技能层和 Agent 作用域 API。升级 DSH 后请先跑一遍 `node --test test/rules.test.js`，再在会话里确认 `tools:sdk` 和技能目录。

## 它怎么工作

- 工具组：用 `agent.ctx.tools.restrict({ deny })` 遮住该组工具；`tools.guard` 拦截关闭组的调用。关闭组的系统提示段（`computer-use:dsh-cua`、`team:policy`、`tool:automation-run-settings`）在 `system-prompt/assemble` 里清空文本，让系统提示提交层发出替换通知。
- 分组范围：原有插件组之外，还覆盖子代理、规划与目标、后台任务、网页访问、文档与交付、Git 工作树、向用户提问、文件读取、文件编辑和命令行。每个组在面板里都有用途说明和工具列表，新增组默认开启。
- 技能：用 `agent.ctx.get('skills').registerProvider()` 在每个 Agent 的技能层放一个同名 shadow（`modelInvocable` 和 `userInvocable` 都为 false）。目录、`skill` 工具和 `/name` 调用看到的就是它。
- 技能加载器：没有任何模型可调用技能被勾选时，自动 deny `skill` 工具；技能注册表变化后重新检查。
- 保存：状态写入 `%DSH_HOME%/context-lite.json`，然后重新套用到存活 Agent 并让技能缓存失效。
- 插件重载：`apply()` 会遍历 `ctx.agents.list()` 重新挂到存活 Agent，不依赖下一次 `agent/created`。

## 已知限制

CUA 的工具绑定注册在 Agent 自己的工具层，`tools.restrict()` 遮不住，只能清空提示并拒绝调用；`tools:sdk` 里会保留一小段 `cua` 声明。其余工具组会完整移除。细节见 [docs/DETAIL.md](docs/DETAIL.md)。

## 文件

| 文件 | 用途 |
| --- | --- |
| `index.js` | Host 插件：状态、工具与技能规则、系统提示、HTTP 路由 |
| `rules.js` | 纯规则表：工具组、默认值、状态归一化 |
| `client.js` | Web 端设置页 |
| `test/rules.test.js` | 规则单测 |
| `docs/DETAIL.md` | 生效机制、范围、限制 |

## 开发

```sh
node --test test/rules.test.js
```

修改后需要 profile 重新组合（例如在 Plugins 页保存一次插件开关），Host 才会加载新的 `index.js`。只改 `client.js` 时也要等重新组合生成新的客户端包。