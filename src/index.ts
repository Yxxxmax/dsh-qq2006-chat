/**
 * dsh-qq2006 — node half.
 *
 * QQ2006 皮肤完全活在浏览器 bundle（lib/client.js）里，node 端不需要任何
 * 宿主能力，也不注册路由。这一半存在只是为了让 plugin loader 有一个合法的
 * 服务端入口可 import：没有浏览器端的环境（TUI / ACP / headless）自然就是
 * 没有皮肤，这正是正确的降级行为。
 *
 * @module @dsh-external/dsh-qq2006-chat
 */

/** 插件显示名（与 cordis.patch.yml 中的 id 一致）。 */
export const name = 'dsh-qq2006-chat'

/** 无需宿主能力。 */
export const inject: string[] = []

/**
 * Node 端无事可做：皮肤注册、素材、交互全部在浏览器端完成。
 * @param _ctx - 宿主上下文，此插件不使用。
 */
export function apply(_ctx: unknown): void {
  // no-op：整个皮肤由 client half 接管。
}
