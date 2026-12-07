"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { App } from "antd";
import PdfViewer from "@/components/shared/documents/PdfViewer";
import { saveBlob } from "@/lib/api";
import { chatFile, conversationMessages, editChatMessage, moderateChatMessage, sendChatFile, sendChatMessage } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import Icon from "@/ui-components/icons/Icon";
import ChatMessage, { ChatDocument, ChatSeparator } from "@/ui-components/chat/ChatMessage";
import styles from "./chat.module.css";

const time = (d) => new Date(d).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
const day = (d) => new Date(d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

/**
 * One conversation (spec §3.5): history (50 per page, "Load earlier"), polling every 3 s for new messages,
 * typing indicator, read receipts, attachments, document and booking cards, edit own message within 5 min,
 * failed send with retry, offline banner, locked state, patient emergency card. Admins get internal notes and
 * per-message Copy / Flag / Hide. `tools` = extra composer buttons (doctor quick replies, share, suggest booking).
 */
export default function ChatThread({ role, conversationId, compact = false, tools = null, onLoaded, header = null }) {
  const { message } = App.useApp();
  const [state, setState] = useState({ id: null, conv: null, messages: [], hasMore: false, otherReadAt: null, error: null });
  const [text, setText] = useState("");
  const [internal, setInternal] = useState(false);
  const [pending, setPending] = useState([]); // [{ key, text, failed }]
  const [editing, setEditing] = useState(null);
  const [online, setOnline] = useState(true);
  const [viewing, setViewing] = useState(null);
  const list = useRef(null);
  const typingAt = useRef(0);
  const fileInput = useRef(null);
  const atBottom = useRef(true);

  const current = state.id === conversationId ? state : { conv: null, messages: [], hasMore: false };
  const last = current.messages.at(-1)?.createdAt;

  const merge = (prev, incoming) => {
    const ids = new Set(prev.map((m) => m.id));
    return [...prev.map((m) => incoming.find((x) => x.id === m.id) ?? m), ...incoming.filter((m) => !ids.has(m.id))];
  };

  // First page
  useEffect(() => {
    if (!conversationId) return undefined;
    let live = true;
    conversationMessages(role, conversationId)
      .then((r) => {
        if (!live) return;
        atBottom.current = true;
        setState({ id: conversationId, conv: r.conversation, messages: r.messages, hasMore: r.hasMore, otherReadAt: r.otherReadAt, error: null });
        onLoaded?.(r.conversation);
      })
      .catch((e) => live && setState({ id: conversationId, conv: null, messages: [], hasMore: false, error: e.message }));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload only when the conversation changes
  }, [role, conversationId]);

  // Poll for new messages (+ heartbeat, read receipt, typing)
  const poll = useCallback(() => {
    if (!conversationId || state.id !== conversationId) return;
    const typing = Date.now() - typingAt.current < 4000 ? "1" : undefined;
    conversationMessages(role, conversationId, { after: last, typing })
      .then((r) => {
        setOnline(true);
        setState((s) => (s.id === conversationId ? { ...s, conv: r.conversation, messages: merge(s.messages, r.messages), otherReadAt: r.otherReadAt } : s));
      })
      .catch(() => setOnline(false));
  }, [role, conversationId, last, state.id]);
  useEffect(() => {
    const t = setInterval(poll, 3000);
    const off = () => setOnline(false);
    const on = () => (setOnline(true), poll());
    window.addEventListener("offline", off);
    window.addEventListener("online", on);
    return () => {
      clearInterval(t);
      window.removeEventListener("offline", off);
      window.removeEventListener("online", on);
    };
  }, [poll]);

  // Quick replies from the doctor's template menu
  useEffect(() => {
    const onInsert = (e) => setText((t) => (t ? `${t} ${e.detail}` : e.detail));
    window.addEventListener("cz-chat-insert", onInsert);
    return () => window.removeEventListener("cz-chat-insert", onInsert);
  }, []);

  // Keep scrolled to the newest message
  useEffect(() => {
    const el = list.current;
    if (el && atBottom.current) el.scrollTop = el.scrollHeight;
  }, [current.messages.length, pending.length]);

  const older = async () => {
    const first = current.messages[0];
    const r = await conversationMessages(role, conversationId, { before: first.createdAt });
    atBottom.current = false;
    setState((s) => ({ ...s, messages: [...r.messages, ...s.messages], hasMore: r.hasMore }));
  };

  const deliver = async (p) => {
    setPending((x) => x.map((y) => (y.key === p.key ? { ...y, failed: false } : y)));
    try {
      const m = await sendChatMessage(role, conversationId, { text: p.text, internal: p.internal });
      atBottom.current = true;
      setPending((x) => x.filter((y) => y.key !== p.key));
      setState((s) => ({ ...s, messages: merge(s.messages, [m]) }));
    } catch (e) {
      setPending((x) => x.map((y) => (y.key === p.key ? { ...y, failed: true, error: e.message } : y)));
    }
  };
  const submit = async (e) => {
    e?.preventDefault();
    const t = text.trim();
    if (!t) return;
    setText("");
    if (editing) {
      try {
        const m = await editChatMessage(role, conversationId, editing, t);
        setState((s) => ({ ...s, messages: merge(s.messages, [m]) }));
      } catch (err) {
        message.error(err.message);
      }
      setEditing(null);
      return;
    }
    const p = { key: Math.random().toString(36).slice(2), text: t, internal };
    setPending((x) => [...x, p]);
    deliver(p);
  };
  const attach = async (file) => {
    if (!file) return;
    try {
      const m = await sendChatFile(role, conversationId, file);
      atBottom.current = true;
      setState((s) => ({ ...s, messages: merge(s.messages, [m]) }));
    } catch (e) {
      message.error(e.message);
    }
  };
  const moderate = async (m, action) => {
    let reason;
    if (action === "hide") {
      reason = window.prompt("Reason for hiding this message (shown in the moderation log)");
      if (!reason) return;
    }
    try {
      const res = await moderateChatMessage(conversationId, m.id, { action, reason });
      setState((s) => ({ ...s, messages: merge(s.messages, [res.message]) }));
      message.success(action === "hide" ? "Message hidden" : action === "unhide" ? "Message restored" : "Message flagged");
    } catch (e) {
      message.error(e.message);
    }
  };
  const openFile = async (m) => {
    try {
      saveBlob(await chatFile(role, conversationId, m.id), m.file.name);
    } catch (e) {
      message.error(e.message);
    }
  };

  if (!conversationId) return <p className={styles.empty}>Choose a conversation.</p>;
  if (current.error) return <p className={styles.empty}>{current.error}</p>;
  if (!current.conv) return <SkeletonLines lines={6} />;

  const conv = current.conv;
  const other = role === "patient" ? conv.doctor : conv.patient;
  const otherTyping = role === "patient" ? conv.typing.doctor : role === "doctor" ? conv.typing.patient : false;
  const emergency = role === "patient" && current.messages.some((m) => m.mine && m.emergency);
  const myLastRead = current.otherReadAt ? new Date(current.otherReadAt) : null;
  let lastDay = null;

  return (
    <div className={`${styles.thread} ${compact ? styles.compact : ""}`}>
      {header}
      {!online && (
        <p className={styles.offline} role="status">
          <Icon name="signal" size={14} /> Reconnecting… messages will send when you&apos;re back online.
        </p>
      )}
      {role !== "admin" && <p className={styles.disclosure}>Clinicyza care staff can see this conversation for care quality and safety.{role === "patient" && other.away && other.autoReply ? ` ${other.name}: “${other.autoReply}”` : ""}</p>}
      {emergency && (
        <div className={styles.emergency} role="alert">
          <strong>If this is an emergency, call 112 now.</strong>
          <span>Chat isn&apos;t monitored around the clock. For chest pain, trouble breathing or thoughts of harming yourself, call 112 or go to the nearest emergency department.</span>
        </div>
      )}
      <div className={styles.messages} ref={list} onScroll={(e) => (atBottom.current = e.currentTarget.scrollHeight - e.currentTarget.scrollTop - e.currentTarget.clientHeight < 40)} aria-live="polite">
        {current.hasMore && (
          <button type="button" className={styles.more} onClick={older}>
            Load earlier messages
          </button>
        )}
        {current.messages.map((m) => {
          const d = day(m.createdAt);
          const sep = d !== lastDay ? <ChatSeparator key={`d-${m.id}`}>{d}</ChatSeparator> : null;
          lastDay = d;
          let body;
          if (m.kind === "system") body = <ChatSeparator>{m.text}</ChatSeparator>;
          else if (m.kind === "document")
            body = <ChatDocument mine={m.mine} title={`${m.document.label} · ${m.document.number}`} detail={m.text || "Shared document"} onView={() => setViewing({ id: m.document.id, number: m.document.number, typeLabel: m.document.label, status: "viewed" })} />;
          else if (m.kind === "internal")
            body = (
              <div className={styles.internal}>
                <small>Internal note · {m.senderName} · admin only</small>
                <p>{m.text}</p>
              </div>
            );
          else
            body = (
              <ChatMessage from={m.senderRole === "admin" ? "admin" : m.senderRole} mine={m.mine} author={m.senderName} time={time(m.createdAt)} edited={m.edited} read={m.mine && myLastRead && myLastRead >= new Date(m.createdAt)} hidden={role !== "admin" && m.hidden}>
                {m.kind === "attachment" ? (
                  <button type="button" className={styles.fileLink} onClick={() => openFile(m)}>
                    <Icon name="clip" size={14} /> {m.file?.name}
                  </button>
                ) : m.kind === "booking" ? (
                  <span className={styles.booking}>
                    <strong>Book a follow-up consultation</strong>
                    {m.booking.note && <span>{m.booking.note}</span>}
                    {role === "patient" && (
                      <Button size="sm" href={`/patient/book?doctor=${conv.doctor.id}`}>
                        Book with {conv.doctor.name}
                      </Button>
                    )}
                  </span>
                ) : (
                  m.text
                )}
                {role === "admin" && m.hidden && <em className={styles.hiddenNote}> (hidden: {m.hidden.reason})</em>}
              </ChatMessage>
            );
          return (
            <div key={m.id} className={styles.item}>
              {sep}
              {body}
              {(m.canEdit || role === "admin") && m.kind !== "system" && (
                <span className={`${styles.msgActions} ${m.mine ? styles.msgActionsMine : ""}`}>
                  {m.canEdit && (
                    <button type="button" onClick={() => (setEditing(m.id), setText(m.text))}>
                      Edit
                    </button>
                  )}
                  {role === "admin" && (
                    <>
                      <button type="button" onClick={() => navigator.clipboard?.writeText(m.text)}>Copy</button>
                      <button type="button" onClick={() => moderate(m, "flag")}>Flag</button>
                      <button type="button" onClick={() => moderate(m, m.hidden ? "unhide" : "hide")}>{m.hidden ? "Unhide" : "Hide"}</button>
                      {m.flags?.length > 0 && <span className={styles.flagTag}>⚑ {m.flags.join(", ")}</span>}
                    </>
                  )}
                </span>
              )}
            </div>
          );
        })}
        {pending.map((p) => (
          <div key={p.key} className={styles.item}>
            <ChatMessage from={role} mine time={p.failed ? "Not sent" : "Sending…"}>
              {p.text}
            </ChatMessage>
            {p.failed && (
              <span className={`${styles.msgActions} ${styles.msgActionsMine}`}>
                <button type="button" onClick={() => deliver(p)}>Retry</button>
                <button type="button" onClick={() => setPending((x) => x.filter((y) => y.key !== p.key))}>Discard</button>
              </span>
            )}
          </div>
        ))}
        {otherTyping && <p className={styles.typing}>{other.name} is typing…</p>}
      </div>
      {conv.locked && role !== "admin" ? (
        <p className={styles.locked}>
          <Icon name="lock" size={16} /> This conversation was locked by Clinicyza. {role === "patient" ? "Contact support if you need help." : ""}
        </p>
      ) : (
        <form className={styles.composer} onSubmit={submit}>
          {editing && (
            <p className={styles.editing}>
              Editing your message ·{" "}
              <button type="button" onClick={() => (setEditing(null), setText(""))}>
                Cancel
              </button>
            </p>
          )}
          {role === "admin" && (
            <label className={`${styles.internalToggle} ${internal ? styles.internalOn : ""}`}>
              <input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} /> Internal note (admin only)
            </label>
          )}
          {role === "admin" && !internal && <small className={styles.posting}>Posting as Admin, visible to doctor and patient</small>}
          {tools}
          <div className={styles.row}>
            <button type="button" className={styles.iconBtn} onClick={() => fileInput.current?.click()} aria-label="Attach a photo or PDF">
              <Icon name="clip" size={18} />
            </button>
            <input ref={fileInput} type="file" hidden accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => (attach(e.target.files[0]), (e.target.value = ""))} />
            <textarea
              aria-label="Message"
              rows={1}
              value={text}
              placeholder={internal ? "Internal note…" : "Write a message…"}
              onChange={(e) => {
                setText(e.target.value);
                typingAt.current = Date.now();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) submit(e);
              }}
            />
            <Button type="submit" size="sm" disabled={!text.trim()}>
              {editing ? "Save" : "Send"}
            </Button>
          </div>
        </form>
      )}
      <PdfViewer role={role} doc={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}

/** Insert text into the composer from outside (quick replies) — via a custom event. */
export const quickReply = (text) => window.dispatchEvent(new CustomEvent("cz-chat-insert", { detail: text }));
