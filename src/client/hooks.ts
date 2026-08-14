/**
 * dsh-qq2006-chat hooks：ObservableSnapshot 订阅。
 */
import { useMemo, useSyncExternalStore } from 'react'
import type { ConversationSnapshot, SessionId } from '@deepseek-ai/dsh-client-runtime/client'
import type { ISessions } from '@deepseek-ai/dsh-client-runtime/client'

/**
 * 订阅一个 ObservableSnapshot（SessionFace / SnapshotStore 都满足）。
 * 与 web-react 的 useSession 语义一致，但这里在插件作用域手动接线。
 */
export function useObservable<T>(source: { getSnapshot(): T; subscribe(fn: () => void): () => void } | undefined): T | undefined {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return useSyncExternalStore(
    (fn) => (source ? source.subscribe(fn) : () => {}),
    () => (source ? source.getSnapshot() : undefined),
    () => (source ? source.getSnapshot() : undefined),
  )
}

/** 订阅一个会话的对话快照。binding() 是纯解析（render-safe）。 */
export function useSessionFace(sessions: ISessions, sessionId: SessionId | undefined): ConversationSnapshot | undefined {
  // 用 useMemo 稳定 source 引用：binding() 返回的 SessionFace 是稳定对象，
  // 避免 uSES 每次 render 都重新订阅。
  const source = useMemo(
    () => (sessionId ? sessions.binding(sessionId)?.session : undefined),
    [sessions, sessionId],
  )
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return useObservable(source)
}
