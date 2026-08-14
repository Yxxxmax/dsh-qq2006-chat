/**
 * dsh-qq2006 工具函数：会话→头像映射、消息文本提取、时间格式化。
 */
import type {
  AssistantBlock,
  ConversationNode,
} from '@deepseek-ai/dsh-client-runtime/client'
import { ASSETS } from './assets.generated.ts'

/** 内容块的最小结构（text 块取文本用）。 */
export interface TextishBlock {
  type: string
  text?: string
}

/** 从内容块中提取纯文本（用户/工具结果通用）。 */
export function contentText(content: readonly TextishBlock[]): string {
  return content
    .filter((b) => b.type === 'text')
    .map((b) => b.text ?? '')
    .join('')
}

/** 从 assistant blocks 中提取纯文本（正文部分）。 */
export function assistantText(blocks: readonly AssistantBlock[]): string {
  return blocks.filter((b) => b.kind === 'text').map((b) => (b as { text: string }).text).join('')
}

/** 提取推理文本（折叠展示用）。 */
export function assistantReasoning(blocks: readonly AssistantBlock[]): string {
  return blocks.filter((b) => b.kind === 'reasoning').map((b) => (b as { text: string }).text).join('')
}

/** 提取工具调用摘要。 */
export function assistantTools(blocks: readonly AssistantBlock[]): { name: string; argsRaw: string }[] {
  return blocks
    .filter((b) => b.kind === 'tool-call')
    .map((b) => ({ name: (b as { name: string }).name, argsRaw: (b as { argsRaw: string }).argsRaw }))
}

/** 一个节点的可显示文本（皮肤渲染用）。 */
export function nodeText(node: ConversationNode): string {
  switch (node.kind) {
    case 'user':
    case 'steering':
    case 'context':
      return contentText(node.content)
    case 'assistant':
      return assistantText(node.blocks)
    case 'tool-result':
      return contentText(node.content)
    case 'turn-error':
      return node.message
    case 'command':
      return node.outcome?.text ?? (node.name ? `/${node.name} ${node.args ?? ''}` : '')
    case 'compaction':
      return node.summary ?? '（历史已压缩）'
    default:
      return ''
  }
}

/** 节点类型 → 皮肤显示名。 */
export function nodeSpeaker(node: ConversationNode, selfTitle: string, friendTitle: string): string {
  switch (node.kind) {
    case 'user':
      return selfTitle || '我'
    case 'assistant':
      return friendTitle || 'DeepSeek'
    case 'steering':
      return selfTitle || '我'
    default:
      return '系统'
  }
}

/** 节点类型 → 是否算"我的消息"。 */
export function isMyNode(node: ConversationNode): boolean {
  return node.kind === 'user' || node.kind === 'steering'
}

/** 节点类型 → 皮肤行类别（my / friend / tool / reasoning / stream）。 */
export function nodeClass(node: ConversationNode): string {
  if (isMyNode(node)) return 'my'
  switch (node.kind) {
    case 'assistant':
      return ''
    case 'tool-result':
    case 'turn-error':
    case 'command':
    case 'compaction':
    case 'model-retry':
    case 'turn-max-tokens':
      return 'dshqq-tool'
    default:
      return 'dshqq-tool'
  }
}

/** Unix epoch ms → HH:MM:SS。 */
export function formatTime(time: number): string {
  const d = new Date(time)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

/** 稳定哈希：会话 id → [0, count) 索引，用于选头像。 */
function hashOf(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

/** 实际头像数（assets/img/avatar/1..117.png）。 */
const AVATAR_COUNT = 117

/** 会话 → QQ 头像 data URI（按会话 id 稳定分配）。 */
export function avatarFor(sessionId: string): string {
  const idx = (hashOf(sessionId) % AVATAR_COUNT) + 1
  return ASSETS[`img/avatar/${idx}.png`] ?? ASSETS['img/avatar/1.png']
}

/** 本机用户头像（固定一张）。 */
export function selfAvatar(): string {
  return ASSETS['img/avatar/97.png']
}

/** 声音播放（内联 data URI）。 */
export function playSound(name: string): void {
  const uri = ASSETS[`sound/${name}.mp3`]
  if (!uri) return
  try {
    void new Audio(uri).play().catch(() => {})
  } catch {
    /* 音频被浏览器策略拦截时静默失败 */
  }
}

/** 时间差 → "x分钟前" 风格（会话列表签名）。 */
export function relativeTime(ts: number): string {
  const diff = Date.now() - ts
  if (diff < 60_000) return '刚刚'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} 分钟前`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} 小时前`
  return `${Math.floor(diff / 86_400_000)} 天前`
}
