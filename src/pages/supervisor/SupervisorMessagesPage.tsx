import { useEffect, useMemo, useState } from 'react';
import { messagesApi, type MessageContact, type MessageItem } from '../../api/endpoints';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { MessageCircle, MoreVertical, Pencil, Send, Trash2, User } from 'lucide-react';

const ACCENT = '#2563eb';

function initials(first?: string, last?: string) {
  const a = (first?.[0] ?? '').toUpperCase();
  const b = (last?.[0] ?? '').toUpperCase();
  return (a + b) || '?';
}

export default function SupervisorMessagesPage() {
  const { user } = useAuth();
  const [contacts, setContacts] = useState<MessageContact[]>([]);
  const [activeContactId, setActiveContactId] = useState<number | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [draft, setDraft] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState('');
  const [menuOpenId, setMenuOpenId] = useState<number | null>(null);

  const activeContact = useMemo(
    () => contacts.find((c) => c.id === activeContactId) ?? null,
    [contacts, activeContactId]
  );

  const loadContacts = () => {
    messagesApi.contacts().then((r) => {
      setContacts(r.data ?? []);
      if (!activeContactId && r.data?.length) setActiveContactId(r.data[0].id);
    }).catch(() => setContacts([]));
  };

  const loadConversation = () => {
    if (!activeContactId) return;
    messagesApi.conversation(activeContactId, 0, 200).then((r) => {
      const list = (r.data.content ?? []).slice().reverse();
      setMessages(list);
      list.forEach((m) => {
        if (user && m.receiver?.id === user.id && !m.readAt) {
          void messagesApi.markRead(m.id);
        }
      });
    }).catch(() => setMessages([]));
  };

  useEffect(() => {
    loadContacts();
  }, []);

  useEffect(() => {
    loadConversation();
  }, [activeContactId]);

  useEffect(() => {
    const id = setInterval(() => {
      loadConversation();
      void messagesApi.unreadCount();
    }, 30000);
    return () => clearInterval(id);
  }, [activeContactId, user?.id]);

  useEffect(() => {
    const close = () => setMenuOpenId(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, []);

  const send = async () => {
    if (!activeContactId || !draft.trim()) return;
    try {
      await messagesApi.send(activeContactId, draft.trim());
      setDraft('');
      loadConversation();
    } catch {
      toast.error('Failed to send message');
    }
  };

  const startEdit = (m: MessageItem) => {
    setEditingId(m.id);
    setEditText(m.content);
    setMenuOpenId(null);
  };

  const saveEdit = async () => {
    if (!editingId || !editText.trim()) return;
    try {
      await messagesApi.update(editingId, editText.trim());
      setEditingId(null);
      loadConversation();
      toast.success('Message updated');
    } catch {
      toast.error('Could not update message');
    }
  };

  const remove = async (id: number) => {
    if (!window.confirm('Delete this message?')) return;
    try {
      await messagesApi.delete(id);
      setMenuOpenId(null);
      if (editingId === id) setEditingId(null);
      loadConversation();
    } catch {
      toast.error('Could not delete message');
    }
  };

  const isMine = (m: MessageItem) => user != null && m.sender?.id === user.id;

  return (
    <div className="grid h-[calc(100vh-190px)] grid-cols-1 gap-4 lg:grid-cols-[minmax(260px,320px)_1fr]">
      <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-4 py-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <MessageCircle className="h-4 w-4" style={{ color: ACCENT }} aria-hidden />
            Conversations
          </h2>
        </div>
        <div className="flex-1 space-y-1 overflow-auto p-2">
          {contacts.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveContactId(c.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${
                activeContactId === c.id
                  ? 'text-white shadow-md'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
              style={
                activeContactId === c.id
                  ? { backgroundColor: ACCENT }
                  : undefined
              }
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                  activeContactId === c.id ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {initials(c.firstName, c.lastName)}
              </span>
              <span className="min-w-0 truncate font-medium">
                {c.firstName} {c.lastName}
              </span>
            </button>
          ))}
          {!contacts.length && (
            <p className="px-2 py-6 text-center text-sm text-slate-500">No contacts in your scope.</p>
          )}
        </div>
      </div>

      <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <div
          className="flex shrink-0 items-center gap-3 border-b border-slate-100 px-4 py-3"
          style={{ background: `linear-gradient(90deg, rgba(37,99,235,0.06) 0%, #fff 100%)` }}
        >
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white shadow"
            style={{ backgroundColor: ACCENT }}
          >
            {activeContact ? initials(activeContact.firstName, activeContact.lastName) : <User className="h-5 w-5" />}
          </span>
          <div className="min-w-0">
            <h3 className="truncate font-semibold text-slate-900">
              {activeContact ? `${activeContact.firstName} ${activeContact.lastName}` : 'Select a conversation'}
            </h3>
            {activeContact && (
              <p className="text-xs text-slate-500">{activeContact.role?.replace('_', ' ')}</p>
            )}
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-auto bg-slate-50/80 px-4 py-4">
          {messages.map((m) => {
            const mine = isMine(m);
            const showMenu = mine && editingId !== m.id;
            return (
              <div
                key={m.id}
                className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`group relative max-w-[min(100%,28rem)] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                    mine
                      ? 'rounded-br-md text-white'
                      : 'rounded-bl-md border border-slate-200/80 bg-white text-slate-800'
                  }`}
                  style={mine ? { backgroundColor: ACCENT } : undefined}
                >
                  {editingId === m.id ? (
                    <div className="space-y-2" onClick={(e) => e.stopPropagation()}>
                      <textarea
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        className="min-h-[88px] w-full resize-y rounded-lg border border-white/40 bg-white/10 px-3 py-2 text-white placeholder:text-white/60 focus:outline-none focus:ring-2 focus:ring-white/50"
                        maxLength={2000}
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          className="rounded-lg bg-white/20 px-3 py-1 text-xs font-medium text-white hover:bg-white/30"
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="rounded-lg bg-white px-3 py-1 text-xs font-semibold"
                          style={{ color: ACCENT }}
                          onClick={() => void saveEdit()}
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="whitespace-pre-wrap break-words">{m.content}</p>
                      <div className="mt-1 flex items-center justify-between gap-2 text-[11px] opacity-85">
                        <span>
                          {format(new Date(m.updatedAt || m.createdAt), 'HH:mm')}
                          {m.updatedAt && m.updatedAt !== m.createdAt ? ' · edited' : ''}
                        </span>
                        {showMenu && (
                          <div className="relative opacity-0 transition group-hover:opacity-100">
                            <button
                              type="button"
                              className="rounded-md p-1 hover:bg-white/20"
                              aria-label="Message actions"
                              onMouseDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                                setMenuOpenId((id) => (id === m.id ? null : m.id));
                              }}
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>
                            {menuOpenId === m.id && (
                              <div
                                className="absolute right-0 top-full z-10 mt-1 min-w-[140px] overflow-hidden rounded-lg border border-slate-200 bg-white py-1 text-slate-800 shadow-lg"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs hover:bg-slate-50"
                                  onClick={() => startEdit(m)}
                                >
                                  <Pencil className="h-3.5 w-3.5" /> Edit
                                </button>
                                <button
                                  type="button"
                                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-red-600 hover:bg-red-50"
                                  onClick={() => void remove(m.id)}
                                >
                                  <Trash2 className="h-3.5 w-3.5" /> Delete
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="shrink-0 border-t border-slate-100 bg-white p-3">
          <div className="flex gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
              placeholder="Type a message…"
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-sm shadow-inner focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
            <button
              type="button"
              onClick={() => void send()}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:brightness-95 active:brightness-90"
              style={{ backgroundColor: ACCENT }}
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
