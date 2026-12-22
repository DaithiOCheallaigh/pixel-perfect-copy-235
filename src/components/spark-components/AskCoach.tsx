import { Fragment, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { findAnswer, SAMPLE_QUESTION } from "./coachAnswers";
import { Icon } from "./icons";
import "./spark-components.css";
import "./ask-coach.css";

const WAIT_MS = 1400;
const DAY_MS = 864e5;

interface Turn { q: string; done: boolean }
interface Chat { id: string; title: string; at: number; turns: Turn[] }
type Place = "nav" | "list";
interface Menu { chat: Chat; place: Place; anchor: HTMLElement; confirm: boolean }

let uid = 0;
const newId = () => `chat-${++uid}`;

const seedChat = (title: string, daysAgo: number): Chat => ({ id: newId(), title, at: Date.now() - daysAgo * DAY_MS, turns: [{ q: title, done: true }] });
const seedChats = () => [
  seedChat("How is small cell lung cancer different?", 1),
  seedChat("Memory hooks for lung tumors", 3),
  seedChat("What are the main types of lung cancer?", 8),
];

function when(at: number) {
  const day = (t: number) => new Date(t).setHours(0, 0, 0, 0);
  const n = Math.round((day(Date.now()) - day(at)) / DAY_MS);
  if (n <= 0) return "Today";
  if (n === 1) return "Yesterday";
  if (n < 7) return `${n} days ago`;
  return new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** Approved transparency copy: keep word for word. */
const NOTICE = "Responses are AI-generated without human review and may contain inaccuracies. Verify important information with authoritative sources.";

const Wordmark = () => (
  <>
    <span className="sc-coach-spark"><Icon name="sparkle" size={18} /></span>
    <span className="sc-coach-wordmark">AI Coach</span>
  </>
);

const PrinciplesLink = ({ asText }: { asText?: boolean }) => {
  const label = <><span>View Elsevier’s Responsible AI principles</span> <Icon name="upRight" size={8} /></>;
  // The thumbnail sits inside a card link, where a second link would be invalid.
  if (asText) return <span className="sc-coach-principles">{label}</span>;
  return (
    <a className="sc-coach-principles" href="https://www.elsevier.com/about/policies-and-standards/responsible-ai-principles" target="_blank" rel="noreferrer">
      {label}
      <span className="sr-only"> (opens in new tab)</span>
    </a>
  );
};

interface PromptProps {
  inputRef?: RefObject<HTMLTextAreaElement>;
  onAsk?: (q: string) => void;
  /** Fixed text for the thumbnail; makes the prompt read-only. */
  preview?: string;
}

function Prompt({ inputRef, onAsk, preview }: PromptProps) {
  const [draft, setDraft] = useState("");
  const own = useRef<HTMLTextAreaElement>(null);
  const ref = inputRef ?? own;
  const id = useId();
  const fixed = preview !== undefined;
  const text = preview ?? draft;
  const ready = text.trim() !== "";

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [text, ref]);

  const submit = () => {
    if (!ready || fixed) return;
    onAsk?.(text.trim());
    setDraft("");
  };

  return (
    <form className="sc-coach-prompt-block" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <div className="sc-coach-prompt">
        <label className="sr-only" htmlFor={id}>Ask AI Coach…</label>
        <textarea
          id={id}
          ref={ref}
          rows={1}
          value={text}
          readOnly={fixed}
          tabIndex={fixed ? -1 : undefined}
          placeholder="Ask AI Coach…"
          aria-describedby={`${id}-notice`}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
        />
        <button type="submit" className="sc-coach-action sc-coach-ask" disabled={!ready} tabIndex={fixed ? -1 : undefined}>Ask</button>
      </div>
      <div id={`${id}-notice`} className="sc-coach-notice">
        <p>{NOTICE}</p>
        <PrinciplesLink asText={fixed} />
      </div>
    </form>
  );
}

/** The entry point as it sits on the Study page, shared by the live flow and the thumbnail. */
export function CoachPrompt({ onOpen, ...prompt }: PromptProps & { onOpen?: () => void }) {
  return (
    <div className="sc-coach-start">
      <button type="button" className="sc-coach-launcher" aria-label="Open AI Coach" onClick={onOpen} tabIndex={onOpen ? undefined : -1}>
        <Wordmark />
        <Icon name="upRight" size={12} />
      </button>
      <h3 className="sc-coach-title">Hi Aoife, what do you want to work on?</h3>
      <Prompt {...prompt} />
    </div>
  );
}

interface FlyoutProps {
  anchor: HTMLElement;
  side: "right" | "below";
  width: number;
  label: string;
  onClose: (returnFocus: boolean) => void;
  children: ReactNode;
}

/** Popover placed inside the chat screen, so it moves with the page. Escape closes only the popover. */
function Flyout({ anchor, side, width, label, onClose, children }: FlyoutProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number }>();
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  useLayoutEffect(() => {
    const el = ref.current;
    const frame = el?.closest<HTMLElement>(".sc-coach-chat");
    if (!el || !frame) return;
    const place = () => {
      const f = frame.getBoundingClientRect();
      const a = anchor.getBoundingClientRect();
      const right = a.right - f.left + 8;
      const fits = side === "right" && right + width <= f.width - 8;
      const left = fits ? right : Math.max(8, a.right - f.left - width);
      const top = fits ? a.top - f.top - 8 : a.bottom - f.top + 6;
      setPos({ left, top: Math.max(8, Math.min(top, f.height - el.offsetHeight - 8)) });
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(frame);
    return () => ro.disconnect();
  }, [anchor, side, width]);

  const placed = pos !== undefined;
  useEffect(() => {
    const el = ref.current;
    if (placed) (el?.querySelector<HTMLElement>("[data-first]") ?? el?.querySelector<HTMLElement>("button, a"))?.focus({ preventScroll: true });
  }, [placed]);

  useEffect(() => {
    const outside = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!ref.current?.contains(t) && !anchor.contains(t)) close.current(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [anchor]);

  return (
    <div
      ref={ref}
      role="dialog"
      tabIndex={-1}
      aria-label={label}
      className="sc-coach-flyout"
      style={{ width, left: pos?.left ?? 0, top: pos?.top ?? 0, visibility: placed ? "visible" : "hidden" }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose(true);
        }
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          const items = [...e.currentTarget.querySelectorAll<HTMLElement>(".sc-coach-menu-item")];
          const i = items.indexOf(document.activeElement as HTMLElement);
          if (i < 0) return;
          e.preventDefault();
          items[(i + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length].focus();
        }
      }}
    >
      {children}
    </div>
  );
}

function GeneratedByAi() {
  const btn = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) btn.current?.focus();
  };
  return (
    <>
      <button ref={btn} type="button" className="sc-coach-ai-label" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(!open)}>
        <Icon name="aiLabel" size={16} /> Generated by AI
      </button>
      {open && btn.current && (
        <Flyout anchor={btn.current} side="below" width={288} label="Notice of AI use" onClose={close}>
          <div className="sc-coach-pop">
            <div className="flex items-center justify-between">
              <strong>Notice of AI use</strong>
              <button type="button" className="sc-btn sc-coach-icon" aria-label="Close" onClick={() => close(true)}><Icon name="close" size={16} /></button>
            </div>
            <p>{NOTICE}</p>
            <PrinciplesLink />
          </div>
        </Flyout>
      )}
    </>
  );
}

function RenameInput({ title, onEnd }: { title: string; onEnd: (title: string | null) => void }) {
  const [value, setValue] = useState(title);
  const ref = useRef<HTMLInputElement>(null);
  const ended = useRef(false);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.select();
  }, []);
  const end = (t: string | null) => {
    if (ended.current) return;
    ended.current = true;
    onEnd(t);
  };
  return (
    <input
      ref={ref}
      className="sc-coach-field sc-coach-rename"
      aria-label="Chat title"
      maxLength={120}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => end(value)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.nativeEvent.isComposing) end(value);
        if (e.key === "Escape") {
          e.stopPropagation();
          end(null);
        }
      }}
    />
  );
}

function Answer({ question }: { question: string }) {
  const answer = findAnswer(question);
  if (!answer) {
    return (
      <>
        <p>This is where AI Coach answers “{question}”. In the product the response comes from the AI Coach service and appears here as it is written.</p>
        <p>This demo has sample answers on lung cancer. Try “{SAMPLE_QUESTION}”.</p>
      </>
    );
  }
  return (
    <>
      <p><strong>{answer.title}</strong></p>
      {answer.intro && <p>{answer.intro}</p>}
      {answer.groups.map((g, i) => (
        <div key={i} className="grid gap-1">
          {g.heading && <p className="font-semibold">{g.heading}</p>}
          <ul>{g.items.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
      ))}
    </>
  );
}

const Conversation = ({ chat }: { chat: Chat }) => (
  <>
    {chat.turns.map((t, i) => (
      <div key={i} className="sc-coach-turn">
        <div className="sc-coach-you">
          <strong>You</strong>
          <p>{t.q}</p>
        </div>
        {t.done ? (
          <article className="sc-coach-reply">
            <header>
              <span className="sc-coach-brand"><Wordmark /></span>
              <GeneratedByAi />
            </header>
            <Answer question={t.q} />
          </article>
        ) : (
          <p className="sc-coach-muted">Preparing response…</p>
        )}
      </div>
    ))}
  </>
);

interface ChatScreenProps {
  chats: Chat[];
  openId: string | null;
  setOpenId: (id: string | null) => void;
  ask: (q: string) => void;
  rename: (id: string, title: string) => void;
  remove: (id: string) => void;
  close: () => void;
}

function ChatScreen({ chats, openId, setOpenId, ask, rename, remove, close }: ChatScreenProps) {
  const [view, setView] = useState<"chat" | "list">("chat");
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [editing, setEditing] = useState<{ id: string; place: Place } | null>(null);
  const [query, setQuery] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const prompt = useRef<HTMLTextAreaElement>(null);
  const newChat = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const thread = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const chat = chats.find((c) => c.id === openId);
  const waiting = chat?.turns.some((t) => !t.done) ?? false;

  // preventScroll throughout: opening a chat must never move the page around the component.
  const focusPrompt = useCallback(() => prompt.current?.focus({ preventScroll: true }), []);
  useEffect(focusPrompt, [focusPrompt]);
  useEffect(() => {
    const el = thread.current;
    if (!el || view !== "chat") return;
    // Bring the latest question to the top, so its reply reads from the start.
    const last = el.querySelector<HTMLElement>(".sc-coach-turn:last-child");
    el.scrollTop = last ? el.scrollTop + last.getBoundingClientRect().top - el.getBoundingClientRect().top - 12 : 0;
  }, [openId, chat?.turns.length, waiting, view]);

  const open = (id: string | null) => {
    setOpenId(id);
    setView("chat");
    setDrawer(false);
    focusPrompt();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      if (drawer) setDrawer(false);
      else close();
    }
    if (e.key !== "Tab" || !root.current) return;
    const items = [...root.current.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], input, textarea")].filter(
      (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden",
    );
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === root.current)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  const confirmDelete = ({ chat: gone, place }: Menu) => {
    setMenu(null);
    remove(gone.id);
    if (gone.id === openId) setOpenId(null);
    (place === "list" ? search : newChat).current?.focus({ preventScroll: true });
  };

  const endRename = (id: string, place: Place, title: string | null) => {
    if (title?.trim()) rename(id, title.trim());
    // Return focus to the row unless the person has already moved it elsewhere.
    const byKey = document.activeElement?.classList.contains("sc-coach-rename");
    setEditing(null);
    if (byKey) requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-more="${place}-${id}"]`)?.focus({ preventScroll: true }));
  };

  const more = (c: Chat, place: Place) => {
    const expanded = menu?.chat.id === c.id && menu.place === place;
    return (
      <button
        type="button"
        className="sc-btn sc-coach-icon sc-coach-more"
        data-more={`${place}-${c.id}`}
        aria-label={`More options for ${c.title}`}
        aria-haspopup="dialog"
        aria-expanded={expanded}
        onClick={(e) => setMenu(expanded ? null : { chat: c, place, anchor: e.currentTarget, confirm: false })}
      >
        <Icon name="ellipsis" size={20} />
      </button>
    );
  };

  const isEditing = (c: Chat, place: Place) => editing?.id === c.id && editing.place === place;
  const editor = (c: Chat, place: Place) => <RenameInput title={c.title} onEnd={(t) => endRename(c.id, place, t)} />;
  const found = chats.filter((c) => c.title.toLowerCase().includes(query.trim().toLowerCase()));
  const closeMenu = (m: Menu, back: boolean) => {
    setMenu(null);
    if (back) m.anchor.focus({ preventScroll: true });
  };

  return (
    <div ref={root} className="sc-coach-chat" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} onKeyDown={onKeyDown}>
      {drawer && <div className="sc-coach-scrim" onClick={() => setDrawer(false)} />}

      <nav className="sc-coach-nav" data-collapsed={collapsed} data-open={drawer} aria-label="AI Coach">
        <div className="sc-coach-nav-head">
          <h3 id={titleId} className="sc-coach-brand"><Wordmark /></h3>
          <button
            type="button"
            className="sc-btn sc-coach-icon"
            aria-label={collapsed && !drawer ? "Expand side panel" : "Collapse side panel"}
            onClick={() => (drawer ? setDrawer(false) : setCollapsed(!collapsed))}
          >
            <Icon name="panelLeft" />
          </button>
        </div>
        <div className="sc-coach-nav-menu">
          <button ref={newChat} type="button" className="sc-coach-nav-item sc-coach-new" title={collapsed ? "New chat" : undefined} onClick={() => open(null)}>
            <Icon name="addCircle" size={22} /><span>New chat</span>
          </button>
          <button
            type="button"
            className="sc-coach-nav-item"
            aria-current={view === "list" ? "page" : undefined}
            title={collapsed ? "Your chats" : undefined}
            onClick={() => { setView("list"); setDrawer(false); }}
          >
            <Icon name="speech" size={22} /><span>Your chats</span>
          </button>
        </div>
        <div className="sc-coach-recent" onScroll={() => menu?.place === "nav" && setMenu(null)}>
          <h4>Recent chats</h4>
          {chats.length === 0 && <p className="sc-coach-muted">Your chats will appear here.</p>}
          <ul>
            {chats.map((c) => (
              <li key={c.id} className="sc-coach-row" data-selected={view === "chat" && c.id === openId}>
                {isEditing(c, "nav") ? editor(c, "nav") : (
                  <button type="button" className="sc-coach-row-main" aria-current={(view === "chat" && c.id === openId) || undefined} onClick={() => open(c.id)}>
                    <span className="line-clamp-2">{c.title}</span>
                    <span className="sc-coach-muted">{when(c.at)}</span>
                  </button>
                )}
                {more(c, "nav")}
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <div className="sc-coach-main">
        <div className="sc-coach-bar">
          <button type="button" className="sc-btn sc-coach-icon sc-coach-drawer-btn" aria-label="Open side panel" onClick={() => setDrawer(true)}>
            <Icon name="panelLeft" />
          </button>
          <button type="button" className="sc-btn sc-coach-close" onClick={close}><Icon name="close" size={18} /> Close</button>
        </div>

        <div ref={thread} className="sc-coach-thread">
          <div className="sc-coach-column">
            {view === "list" ? (
              <section className="sc-coach-list">
                <div className="flex items-baseline justify-between gap-4">
                  <h4 className="sc-coach-title">Your chats</h4>
                  <button type="button" className="sc-coach-link" onClick={() => { setView("chat"); focusPrompt(); }}>Back to chat</button>
                </div>
                <p>Revisit your conversations to manage your chats and pick up where you left off.</p>
                <label className="grid gap-2">
                  Search chats
                  <input ref={search} type="search" className="sc-coach-field" value={query} onChange={(e) => setQuery(e.target.value)} />
                </label>
                {chats.length === 0 && <p className="sc-coach-muted">Your chats will appear here.</p>}
                {chats.length > 0 && found.length === 0 && <p>No chats match “{query}”.</p>}
                <ul>
                  {found.map((c) => (
                    <li key={c.id}>
                      {isEditing(c, "list") ? editor(c, "list") : (
                        <div className="grid min-w-0 flex-1 justify-items-start gap-1">
                          <button type="button" className="sc-coach-link" onClick={() => open(c.id)}>{c.title}</button>
                          <span className="sc-coach-muted">{when(c.at)}</span>
                        </div>
                      )}
                      {more(c, "list")}
                    </li>
                  ))}
                </ul>
              </section>
            ) : chat ? (
              <Conversation key={chat.id} chat={chat} />
            ) : (
              <h4 className="sc-coach-title sc-coach-empty">Welcome back, Aoife</h4>
            )}
          </div>
        </div>

        <div className="sc-coach-column sc-coach-composer">
          <Prompt inputRef={prompt} onAsk={(q) => { setView("chat"); ask(q); }} />
        </div>
      </div>

      <div className="sr-only" role="status">{waiting ? "Preparing response…" : ""}</div>

      {menu && (
        <Fragment key={`${menu.place}-${menu.chat.id}-${menu.confirm}`}>
          <Flyout
            anchor={menu.anchor}
            side={menu.place === "nav" ? "right" : "below"}
            width={menu.confirm ? 256 : 160}
            label={menu.confirm ? "Delete chat" : "Chat options"}
            onClose={(back) => closeMenu(menu, back)}
          >
            {menu.confirm ? (
              <div className="sc-coach-pop">
                <strong>Delete “{menu.chat.title}”?</strong>
                <p>This chat will be removed from your chats. You can’t undo this.</p>
                <div className="flex gap-3">
                  <button type="button" className="sc-coach-action" onClick={() => confirmDelete(menu)}>Delete</button>
                  <button type="button" data-first className="sc-coach-action" data-secondary="true" onClick={() => closeMenu(menu, true)}>Cancel</button>
                </div>
              </div>
            ) : (
              <div className="py-2">
                <button type="button" className="sc-coach-menu-item" onClick={() => { setMenu(null); setEditing({ id: menu.chat.id, place: menu.place }); }}>Rename</button>
                <button type="button" className="sc-coach-menu-item" onClick={() => setMenu({ ...menu, confirm: true })}>Delete</button>
              </div>
            )}
          </Flyout>
        </Fragment>
      )}
    </div>
  );
}

/** The prompt from the Study page and the chat screen it opens. Replies are samples; nothing is sent or saved. */
export default function AskCoach() {
  const [chats, setChats] = useState<Chat[]>(seedChats);
  const [isOpen, setIsOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const startPrompt = useRef<HTMLTextAreaElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((t) => window.clearTimeout(t));
  }, []);

  const wasOpen = useRef(false);
  useEffect(() => {
    if (!isOpen && wasOpen.current) startPrompt.current?.focus({ preventScroll: true });
    wasOpen.current = isOpen;
  }, [isOpen]);

  const patch = (id: string, fn: (c: Chat) => Chat) => setChats((cs) => cs.map((c) => (c.id === id ? fn(c) : c)));

  const ask = (q: string, into: string | null) => {
    const id = into ?? newId();
    const turn = { q, done: false };
    if (into) patch(id, (c) => ({ ...c, turns: [...c.turns, turn] }));
    else setChats((cs) => [{ id, title: q, at: Date.now(), turns: [turn] }, ...cs]);
    setOpenId(id);
    setIsOpen(true);
    // Answer the oldest pending question.
    timers.current.push(window.setTimeout(() => patch(id, (c) => {
      const i = c.turns.findIndex((t) => !t.done);
      return { ...c, turns: c.turns.map((t, n) => (n === i ? { ...t, done: true } : t)) };
    }), WAIT_MS));
  };

  return (
    <div className="sc-coach">
      {isOpen ? (
        <ChatScreen
          chats={chats}
          openId={openId}
          setOpenId={setOpenId}
          ask={(q) => ask(q, openId)}
          rename={(id, title) => patch(id, (c) => ({ ...c, title }))}
          remove={(id) => setChats((cs) => cs.filter((c) => c.id !== id))}
          close={() => setIsOpen(false)}
        />
      ) : (
        <CoachPrompt inputRef={startPrompt} onAsk={(q) => ask(q, null)} onOpen={() => { setOpenId(null); setIsOpen(true); }} />
      )}
    </div>
  );
}
