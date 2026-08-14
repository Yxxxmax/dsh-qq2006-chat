/**
 * dsh-qq2006-chat — DeepSeek Harness Web GUI 对话区的 QQ2006 像素风聊天窗。
 *
 * 策略：只遮蔽 AppFrame 声明的 'conversation' 单插槽（原生对话 UI 占
 * priority 0，本插件以 priority -1 遮蔽，lowest renders）。侧边栏、顶栏、
 * 详情列等原生界面全部保留——DSH 原生会话列表负责选中会话，QQ 聊天窗
 * 跟随 current 渲染真实对话。
 *
 * 数据绑定：
 *  - 当前会话 = ctx.sessions.list 快照里的 current（与原生侧边栏同一事实源）
 *  - 聊天窗口 = sessions.binding(current).session 真实对话快照
 *  - 发送框   = session.prompt([{type:'text',text}], 'queue')
 *  - 停止     = session.cancel()
 */

import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client'
// 侧载 'conversation' 等 AppFrame 子插槽的 SlotMap 类型扩展（仅类型）。
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import { QQChatArea } from './QQChatArea.tsx'

export const name = 'dsh-qq2006-chat'

/** Required services: slot registration + session object layer. */
export const inject = ['slots', 'sessions']

/**
 * Client plugin body：等 'conversation' 声明就绪后注册遮蔽组件。
 * @param ctx - client root context.
 */
export function apply(ctx: ClientContext): void {
  let disposeRegistration: () => void = () => {}

  ctx.slots.inject('conversation', () => {
    disposeRegistration = ctx.slots.register(
      {
        name: 'conversation',
        // 原生对话 UI 已占 priority 0；显式用更低 priority 遮蔽它。
        priority: -1,
        inject: () => ({ sessions: ctx.sessions }),
      },
      QQChatArea,
    )
    return disposeRegistration
  })
}
