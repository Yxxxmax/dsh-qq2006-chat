# dsh-qq2006-chat 🐧

> 只换聊天窗口，不动原生布局——把 DeepSeek Harness Web GUI 的**对话区域**变成 **QQ2006 像素风聊天窗**。

与整页皮肤版 [dsh-qq2006](https://github.com/Yxxxmax/dsh-qq2006) 不同，本插件**不接管整页**：

- DSH 原生侧边栏（会话列表）、顶栏、设置等**全部保留原样**
- 仅把中间对话区域（`conversation` 插槽）换成 QQ2006 聊天窗
- 聊天窗跟随侧边栏当前选中的会话，显示真实对话与推理过程
- 发送框真正发送消息（`session.prompt`），停止按钮真正取消推理（`session.cancel`）

## ✨ 特性

- **QQ2006 聊天窗** — 蓝色渐变标题栏、大/小工具栏、右侧形象栏，全部复刻自经典 QQ2006 像素素材
- **真实对话绑定** — 用户消息、助手回复、工具调用、推理过程、流式「正在输入…」实时显示
- **与原生 UI 共存** — 侧边栏点哪个会话，QQ 聊天窗就显示哪个会话；停用插件即还原
- **素材零请求** — 图片/音效全部内联为 data URI，无外部网络请求

## 📦 安装

构建产物（`lib/`）已随仓库提交，无需本地构建：

```sh
dsh plugin --profile web add github:Yxxxmax/dsh-qq2006-chat
# 如果 dsh web 正在运行，重启后刷新页面
```

可运行 `dsh --profile web --dump-config` 确认插件已进入最终配置。

卸载：

```sh
dsh plugin --profile web remove dsh-qq2006-chat
```

> 注意：请勿与整页皮肤版 dsh-qq2006 同时启用（整页版会接管整个页面）。

## 🏗️ 实现原理

DSH 的 AppFrame 声明了 `sidebar` / `conversation` / `details` 等子插槽；原生对话 UI 以
priority 0 注册在 `conversation` 单插槽。本插件以 `priority: -1` 注册同一插槽将其遮蔽
（lowest renders），只替换对话区域组件，其余 UI 不受影响。

数据绑定：

- 当前会话：`ctx.sessions.list` 快照的 `current`（与原生侧边栏同一事实源）
- 对话快照：`sessions.binding(id).session`（`ObservableSnapshot`，`useSyncExternalStore` 订阅）
- 发送：`session.prompt([{ type: 'text', text }], 'queue')`；停止：`session.cancel()`

## 🛠️ 本地开发

```sh
git clone https://github.com/Yxxxmax/dsh-qq2006-chat.git
cd dsh-qq2006-chat
pnpm install            # 或 npm install
dsh plugin --profile web add .

npm run build           # tsdown → lib/index.js + lib/client.js
npm run typecheck
```

修改 `src/client` 后重新 `npm run build`；`dsh-client-hmr` 在线时浏览器会热更新。

## ⚠️ 备注

- 素材来自经典 QQ2006 复刻项目，仅用于学习研究，请勿商用。
- 本插件与 DeepSeek 及腾讯 QQ 均无关联，纯属怀旧娱乐。

## 📄 License

BSD-3-Clause
