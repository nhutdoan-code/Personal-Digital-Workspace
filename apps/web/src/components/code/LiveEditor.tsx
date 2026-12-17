import { useEffect, useRef, useState } from 'react'
import * as Y from 'yjs'
import { Awareness, applyAwarenessUpdate, encodeAwarenessUpdate, removeAwarenessStates } from 'y-protocols/awareness'
import { yCollab } from 'y-codemirror.next'
import { EditorView, basicSetup } from 'codemirror'
import { Compartment, EditorState } from '@codemirror/state'
import { keymap } from '@codemirror/view'
import { indentWithTab } from '@codemirror/commands'
import { LanguageDescription } from '@codemirror/language'
import { languages } from '@codemirror/language-data'
import { oneDark } from '@codemirror/theme-one-dark'
import { codeApi } from '@/lib/code'

/**
 * One file, edited by everyone who has it open (v0.4.0). The text is a Yjs CRDT shared over the
 * project's live socket, so edits from several people merge without conflicts; each person's cursor
 * and selection show in their color with their name. The text is saved as a draft through the normal
 * file route, only by people who actually typed, a moment after they stop.
 *
 * Socket frames: first byte 0 update, 1 awareness, 2 init, 3 snapshot, 4 compact, 5 ready.
 */
export type Peer = { id: number; name: string; color: string; me: boolean }

export function LiveEditor({ project, branch, path, initial, writable, me, onSaved, onPeers, onError }: {
  project: string; branch: string; path: string; initial: string; writable: boolean
  me: { name: string; color: string }
  onSaved?: () => void
  onPeers?: (p: Peer[]) => void
  onError?: (msg: string) => void
}) {
  const host = useRef<HTMLDivElement>(null)
  // the page's theme, not the stored choice: collaborator pages outside /w are always dark
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme)
  useEffect(() => {
    const mo = new MutationObserver(() => setTheme(document.documentElement.dataset.theme))
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => mo.disconnect()
  }, [])
  const [mode, setMode] = useState<'connecting' | 'live' | 'solo'>('connecting')
  const cbs = useRef({ onSaved, onPeers, onError })
  cbs.current = { onSaved, onPeers, onError }

  useEffect(() => {
    const doc = new Y.Doc()
    const text = doc.getText('t')
    const awareness = new Awareness(doc)
    awareness.setLocalStateField('user', { name: me.name, color: me.color, colorLight: me.color + '33' })
    let view: EditorView | null = null
    let ws: WebSocket | null = null
    let closed = false
    let dirty = false
    let saveTimer: number | undefined
    const lang = new Compartment()

    const save = async () => {
      if (!dirty || !writable) return
      dirty = false
      try { await codeApi.save(project, branch, path, text.toString()); cbs.current.onSaved?.() } catch (e) { dirty = true; cbs.current.onError?.(String((e as Error).message)) }
    }
    const queueSave = () => { dirty = true; window.clearTimeout(saveTimer); saveTimer = window.setTimeout(() => void save(), 1200) }

    const send = (type: number, body: Uint8Array) => {
      if (ws?.readyState !== WebSocket.OPEN) return
      const b = new Uint8Array(body.length + 1)
      b[0] = type; b.set(body, 1)
      ws.send(b)
    }

    doc.on('update', (u: Uint8Array, origin: unknown) => {
      if (origin === 'remote') return
      send(0, u)
      if (origin !== 'init') queueSave()
    })
    awareness.on('update', ({ added, updated, removed }: { added: number[]; updated: number[]; removed: number[] }, origin: unknown) => {
      if (origin !== 'remote') send(1, encodeAwarenessUpdate(awareness, [...added, ...updated, ...removed]))
    })
    awareness.on('change', () => {
      const peers: Peer[] = []
      awareness.getStates().forEach((s, id) => { const u = (s as { user?: { name: string; color: string } }).user; if (u) peers.push({ id, name: u.name, color: u.color, me: id === doc.clientID }) })
      cbs.current.onPeers?.(peers)
    })

    /**
     * plain = a read-only viewer in a room nobody is editing: the shared text is still empty (only an
     * editor may fill it), so show the file as it is, and switch to the live text when edits arrive.
     */
    let plain = false
    const mount = (asPlain = false) => {
      if (view || closed || !host.current) return
      plain = asPlain
      view = new EditorView({
        parent: host.current,
        state: EditorState.create({
          doc: asPlain ? initial : text.toString(),
          extensions: [
            basicSetup,
            keymap.of([indentWithTab]),
            lang.of([]),
            EditorState.readOnly.of(!writable),
            EditorView.editable.of(writable),
            theme === 'dark' ? oneDark : [],
            EditorView.theme({ '&': { height: '100%', fontSize: '13px' }, '.cm-scroller': { fontFamily: 'var(--font-mono, ui-monospace, monospace)' } }),
            asPlain ? [] : yCollab(text, awareness),
          ],
        }),
      })
      const d = LanguageDescription.matchFilename(languages, path)
      if (d) void d.load().then((l) => view?.dispatch({ effects: lang.reconfigure(l) }))
    }

    /** No socket (blocked proxy, old server): edit alone, saving the same way. */
    const solo = () => {
      if (closed || view) return
      setMode('solo')
      if (text.length === 0 && initial) doc.transact(() => text.insert(0, initial), 'init')
      mount()
    }

    try {
      ws = new WebSocket(codeApi.liveUrl(project, branch, path))
      ws.binaryType = 'arraybuffer'
    } catch { solo() }
    const fallback = window.setTimeout(() => { if (!view) { ws?.close(); solo() } }, 5000)
    if (ws) {
      ws.onmessage = (ev) => {
        const b = new Uint8Array(ev.data as ArrayBuffer)
        const type = b[0], body = b.subarray(1)
        if (type === 0) {
          Y.applyUpdate(doc, body, 'remote')
          if (plain && text.length > 0) { view?.destroy(); view = null; mount() }
        }
        else if (type === 1) applyAwarenessUpdate(awareness, body, 'remote')
        else if (type === 2) { if (text.length === 0) doc.transact(() => text.insert(0, initial), 'init') }
        else if (type === 4) send(3, Y.encodeStateAsUpdate(doc))
        else if (type === 5) { window.clearTimeout(fallback); setMode('live'); mount(!writable && text.length === 0 && initial.length > 0); send(1, encodeAwarenessUpdate(awareness, [doc.clientID])) }
      }
      ws.onclose = (ev) => {
        if (closed) return
        if (!view) { window.clearTimeout(fallback); solo(); return }
        // the room ended under us (server restart, project disconnected): keep the text, edit alone
        setMode('solo')
        if (ev.code === 4000) cbs.current.onError?.('reload')
      }
    }

    return () => {
      closed = true
      window.clearTimeout(fallback)
      window.clearTimeout(saveTimer)
      void save()
      removeAwarenessStates(awareness, [doc.clientID], 'local')
      ws?.close()
      view?.destroy()
      awareness.destroy()
      doc.destroy()
    }
    // a new file, branch or rights is a new room
  }, [project, branch, path, writable, theme, me.name, me.color, initial])

  return (
    <div className="relative h-full min-h-[420px]">
      {mode === 'connecting' && <div className="absolute inset-0 grid place-items-center text-xs text-fg-3">Đang mở…</div>}
      <div ref={host} className="h-full [&_.cm-editor]:h-full [&_.cm-editor]:outline-none" />
      {mode === 'solo' && <p className="absolute right-2 bottom-2 rounded bg-surface-2 px-2 py-0.5 text-2xs text-fg-3">Đang sửa một mình (không có kết nối trực tiếp)</p>}
    </div>
  )
}
