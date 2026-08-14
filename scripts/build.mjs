/**
 * dsh-qq2006 构建脚本：委托 tsdown（见 tsdown.config.ts）一次构建两半——
 *  - node 端：src/index.ts  -> lib/index.js + lib/index.d.ts
 *    （plugin loader 启动时 import 的服务端入口，no-op 壳）
 *  - 浏览器端：src/client/index.tsx -> lib/client.js
 *    （包成 harness client-plugin loader 需要的
 *    `window.__ModuleLoader__.load({id, factory})` CJS 形态；平台模块表
 *    external，其余含 base64 素材全打进。）
 *
 * 用法：npm run build（需先在项目目录安装依赖：npm install / pnpm install）
 */
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))

// Windows 下 .bin 里的 CLI 是 .cmd，需要 shell 才能直接执行。
const result = spawnSync('npx', ['tsdown', '-c', 'tsdown.config.ts'], {
  cwd: root,
  stdio: 'inherit',
  shell: true,
})

if (result.status !== 0) {
  process.exit(result.status ?? 1)
}

console.log('built lib/index.js + lib/client.js')
