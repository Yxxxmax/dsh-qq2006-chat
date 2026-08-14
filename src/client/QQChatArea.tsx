/**
 * QQ2006 聊天窗：填充 conversation 列（非浮动窗）。
 * - 跟随原生侧边栏的当前会话（sessions.list.current）
 * - 显示真实对话（snapshot.nodes + 流式 partial）
 * - 发送 = session.prompt()，停止 = session.cancel()
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type {
  AssistantBlock,
  ConversationNode,
  ConversationSnapshot,
  ISessions,
} from '@deepseek-ai/dsh-client-runtime/client'
import { ASSETS } from './assets.generated.ts'
import { qq2006Css } from './QQ2006.css.generated.ts'
import {
  assistantReasoning,
  assistantText,
  assistantTools,
  avatarFor,
  formatTime,
  isMyNode,
  nodeClass,
  nodeSpeaker,
  nodeText,
  playSound,
} from './utils.ts'
import { useObservable, useSessionFace } from './hooks.ts'

interface Props {
  sessions: ISessions
}

/** 消息行的渲染：一条 node 的文本 + 额外块。 */
function NodeRow({ node, selfTitle, friendTitle }: {
  node: ConversationNode
  selfTitle: string
  friendTitle: string
}) {
  const speaker = nodeSpeaker(node, selfTitle, friendTitle)
  const isMy = isMyNode(node)
  const text = nodeText(node)
  const cls = nodeClass(node)

  if (cls === 'dshqq-tool') {
    return (
      <li className="dshqq-tool">
        <p>{speaker}<span>{formatTime(node.time)}</span></p>
        {text !== '' && <p>{text}</p>}
      </li>
    )
  }

  if (node.kind === 'assistant') {
    const reasoning = assistantReasoning(node.blocks)
    const tools = assistantTools(node.blocks)
    return (
      <li className={isMy ? 'my' : ''}>
        <p>{speaker}<span>{formatTime(node.time)}</span></p>
        {text !== '' && <p>{text}</p>}
        {tools.map((t, i) => (
          <p key={i} className="dshqq-tool-text" style={{ color: '#666', fontSize: 11 }}>⚙ {t.name}</p>
        ))}
        {reasoning !== '' && (
          <p style={{ color: '#996633', fontSize: 11 }}>💭 推理：{reasoning.length > 120 ? `${reasoning.slice(0, 120)}…` : reasoning}</p>
        )}
      </li>
    )
  }

  return (
    <li className={isMy ? 'my' : ''}>
      <p>{speaker}<span>{formatTime(node.time)}</span></p>
      {text !== '' && <p>{text}</p>}
    </li>
  )
}

/** 流式尾部：partial blocks（正在生成的助手回复）。 */
function StreamTail({ partial, title }: { partial: readonly AssistantBlock[] | null; title: string }) {
  if (!partial || partial.length === 0) return null
  const text = assistantText(partial)
  const reasoning = assistantReasoning(partial)
  return (
    <li className="dshqq-streaming">
      <p>{title}<span>{formatTime(Date.now())}</span></p>
      {reasoning !== '' && <p style={{ color: '#996633', fontSize: 11 }}>💭 {reasoning.slice(0, 80)}{reasoning.length > 80 ? '…' : ''}</p>}
      <p>{text || '正在输入…'}</p>
    </li>
  )
}

/** 未选中会话时的 QQ 风空态。 */
function QQEmpty() {
  return (
    <div className="dshqq-chat-root">
      <div className="dshqq-im dshqq-im-empty">
        <div className="dshqq-title">
          <div className="dshqq-title-icon"></div>
          <div className="dshqq-title-text">QQ2006 聊天窗</div>
        </div>
        <div className="dshqq-empty">
          <div style={{ fontSize: 28 }}>🐧</div>
          <div>还没有打开会话</div>
          <div style={{ color: '#666' }}>从左侧列表选择一个会话开始聊天</div>
        </div>
      </div>
    </div>
  )
}

export function QQChatArea({ sessions }: Props) {
  const [draft, setDraft] = useState('')
  const listRef = useRef<HTMLUListElement>(null)

  // 注入皮肤 CSS（随组件生命周期装卸，停用插件即还原）。
  useEffect(() => {
    const style = document.createElement('style')
    style.setAttribute('data-dshqq', 'chat-skin')
    style.textContent = qq2006Css()
    document.head.appendChild(style)
    return () => {
      style.remove()
    }
  }, [])

  // 当前会话：与原生侧边栏同一事实源（list.current）。
  const list = useObservable(sessions.list)
  const sessionId = list?.current
  const title = sessionId ? (list?.byId[sessionId]?.displayTitle ?? sessionId) : ''
  const snapshot = useSessionFace(sessions, sessionId)

  const nodes = snapshot?.nodes ?? []
  const partial = snapshot?.partial?.blocks ?? null
  const running = snapshot?.running ?? false

  // 新消息/流式变化时自动滚到底。
  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [nodes.length, partial, running])

  // 会话切换时清空草稿。
  useEffect(() => {
    setDraft('')
  }, [sessionId])

  const send = useCallback((): void => {
    const text = draft.trim()
    if (text === '' || !sessionId) return
    const face = sessions.binding(sessionId)?.session
    if (!face) return
    // DSH 原生支持运行中排队发送（prompt 的 'queue' 模式）。
    void face.prompt([{ type: 'text', text }], 'queue')
    setDraft('')
    playSound('msg')
  }, [draft, sessionId, sessions])

  const stop = useCallback(() => {
    if (!sessionId) return
    const face = sessions.binding(sessionId)?.session
    if (!face) return
    void face.cancel()
  }, [sessionId, sessions])

  // 关闭(C) = 清除当前选择，回到原生空态。
  const close = useCallback(() => {
    sessions.clear()
  }, [sessions])

  if (!sessionId) return <QQEmpty />

  const selfTitle = '我'
  const friendTitle = title || 'DeepSeek'
  const openState = snapshot?.openState ?? 'cold'

  return (
    <div className="dshqq-chat-root">
      <div className="dshqq-im">
        <div className="dshqq-skin">
          <div className="dshqq-title-bg">
            <div className="dshqq-title-left"></div>
            <div className="dshqq-title-center"></div>
            <div className="dshqq-title-right"></div>
          </div>
          <div className="dshqq-body-bg">
            <div className="dshqq-body-left"></div>
            <div className="dshqq-body-center"></div>
            <div className="dshqq-body-right"></div>
          </div>
          <div className="dshqq-bottom-bg">
            <div className="dshqq-bottom-left"></div>
            <div className="dshqq-bottom-center"></div>
            <div className="dshqq-bottom-right"></div>
          </div>
        </div>

        <div className="dshqq-contant">
          {/* 标题栏 */}
          <div className="dshqq-title">
            <div className="dshqq-title-icon"></div>
            <div className="dshqq-title-text">与 {friendTitle} 聊天中{running ? '（对方正在输入…）' : ''}</div>
            <div className="dshqq-title-btns">
              <button id="dshqq-im-close" title="关闭会话" onClick={close}></button>
            </div>
          </div>

          {/* 大工具栏 */}
          <div className="dshqq-im-big-toolbar">
            <button id="dshqq-im-msg" onClick={() => playSound('msg')}>短信</button>
            <button id="dshqq-im-video" onClick={() => playSound('call')}>视频</button>
            <button id="dshqq-im-audio" onClick={() => playSound('call')}>语音</button>
            <button id="dshqq-im-file" onClick={() => playSound('system')}>传文件</button>
            <button id="dshqq-im-3d" onClick={() => playSound('security')}>3D秀</button>
            <button id="dshqq-im-invite" onClick={stop}>停止</button>
          </div>

          <div className="dshqq-im-contant">
            <div className="dshqq-im-main">
              <div className="dshqq-im-chat">
                <div className="dshqq-im-friend-info">
                  <img src={avatarFor(sessionId)} alt="" />
                  <p>
                    {friendTitle}
                    {running ? '（正在运行…）' : snapshot?.blank ? '（空白会话）' : ''}
                  </p>
                </div>
                <ul className="dshqq-im-chat-msg-list" ref={listRef}>
                  {nodes.map((node) => (
                    <NodeRow key={node.seq} node={node} selfTitle={selfTitle} friendTitle={friendTitle} />
                  ))}
                  {running && <StreamTail partial={partial as AssistantBlock[] | null} title={friendTitle} />}
                  {!running && nodes.length === 0 && (
                    <li><p style={{ color: '#999' }}>还没有消息，说点什么吧～</p></li>
                  )}
                  {openState === 'loading' && (
                    <li><p style={{ color: '#999' }}>正在加载历史…</p></li>
                  )}
                  {openState === 'error' && (
                    <li><p style={{ color: '#c00' }}>加载失败：{snapshot?.openError?.message ?? '未知错误'}</p></li>
                  )}
                </ul>
              </div>

              {/* 小工具栏 */}
              <div className="dshqq-im-chat-toolbar">
                <button className="im-toolbar-font"></button>
                <button className="im-toolbar-face"></button>
                <button className="im-toolbar-other"></button>
                <span></span>
                <button className="im-toolbar-picture"></button>
                <button className="im-toolbar-catch"></button>
                <button className="im-toolbar-scene"></button>
                <button className="im-toolbar-bag"></button>
                <button className="im-toolbar-ptt"></button>
              </div>

              {/* 发送框 */}
              <textarea
                className="dshqq-im-chat-send"
                value={draft}
                placeholder={running ? '正在回复，可继续输入排队发送…' : '请输入消息，Enter 发送'}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    send()
                  }
                }}
              />
            </div>

            <div className="dshqq-im-btns">
              <button className="dshqq-btn" onClick={() => playSound('system')}>聊天记录(H)</button>
              <button className="dshqq-btn" onClick={() => playSound('Global')}>消息模式(T)</button>
              <span></span>
              <button className="dshqq-btn" onClick={close}>关闭(C)</button>
              <div style={{ display: 'flex', gap: 2 }}>
                <button className="dshqq-btn" onClick={send}>发送(S)</button>
                <button className="dshqq-btn" style={{ padding: 0 }}>↓</button>
              </div>
            </div>

            {/* 右侧栏：与 im-main 并排在 row 容器内 */}
            <div className="dshqq-im-side">
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <button className="dshqq-im-side-btn">对方形象</button>
              <div className="dshqq-im-show" style={{ backgroundImage: `url("${ASSETS['img/im/show1.gif']}")` }}></div>
            </div>
            <div className="dshqq-im-zone dshqq-single-line">
              <button className="dshqq-im-side-btn">个人空间</button>
              <div>摘要：DeepSeek Harness 深度绑定</div>
              <div>对话：<span>{nodes.length}</span> 条记录</div>
              <div>状态：<span>{running ? '运行中' : '空闲'}</span></div>
            </div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <button className="dshqq-im-side-btn">我的形象</button>
              <div className="dshqq-im-show" style={{ backgroundImage: `url("${ASSETS['img/im/show3.gif']}")` }}></div>
            </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
