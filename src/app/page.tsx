"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  annotateStory,
  fetchFeed,
  fetchTheses,
  nudgeThesis,
  sendChatMessage,
} from "@/lib/api";
import { mergeThesesFromResponse, replaceThesis } from "@/lib/thesis-utils";
import { AnnotateResponse, ChatMessage, NewsItem, Thesis } from "@/lib/types";

type ActionState = {
  adding?: boolean;
  annotating?: boolean;
  dismissing?: boolean;
  message?: string;
  error?: string;
};

function formatPublishedAt(published?: string) {
  if (!published) return null;
  const date = new Date(published);
  if (Number.isNaN(date.valueOf())) return null;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function Chip({ label }: { label: string }) {
  return (
    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
      {label}
    </span>
  );
}

function ColumnShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex h-full flex-col overflow-hidden rounded-3xl bg-white/80 shadow-xl ring-1 ring-slate-200 backdrop-blur">
      <header className="border-b border-slate-100 px-6 py-4">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-emerald-700">
          {title}
        </p>
        <p className="mt-1 text-sm text-slate-600">{description}</p>
      </header>
      <div className="flex-1 overflow-y-auto px-6 py-4">{children}</div>
    </section>
  );
}

function ExistingAnnotation({ text }: { text: string }) {
  return (
    <div className="mt-3 rounded-2xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
      <div className="text-xs font-semibold uppercase tracking-[0.08em] text-emerald-700">
        Existing annotation
      </div>
      <p className="mt-1 leading-relaxed">{text}</p>
    </div>
  );
}

function FeedCard({
  item,
  actionState,
  onAdd,
  onAnnotate,
  onDismiss,
}: {
  item: NewsItem;
  actionState?: ActionState;
  onAdd: (story: number) => Promise<void>;
  onAnnotate: (story: number, annotation: string) => Promise<void>;
  onDismiss: (story: number) => Promise<void>;
}) {
  const initialAnnotation = item.annotation?.annotation || "";
  const [annotation, setAnnotation] = useState(initialAnnotation);
  const [visibleAnnotation, setVisibleAnnotation] = useState(initialAnnotation);
  const [isAnnotating, setIsAnnotating] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [isDismissing, setIsDismissing] = useState(false);
  const [showAnnotate, setShowAnnotate] = useState(false);
  const [showLongContext, setShowLongContext] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (actionState?.error) setError(actionState.error);
    if (actionState?.message) setMessage(actionState.message);
  }, [actionState]);

  useEffect(() => {
    const nextAnnotation = item.annotation?.annotation || "";
    setAnnotation(nextAnnotation);
    setVisibleAnnotation(nextAnnotation);
  }, [item.annotation?.annotation, item.id]);

  const isBusy = isAdding || isAnnotating || isDismissing;

  const handleAdd = async () => {
    setIsAdding(true);
    setError(null);
    setMessage(null);
    try {
      await onAdd(item.id);
      setMessage("Added to theses");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add");
    } finally {
      setIsAdding(false);
    }
  };

  const handleAnnotate = async () => {
    setIsAnnotating(true);
    setError(null);
    setMessage(null);
    try {
      await onAnnotate(item.id, annotation);
      setMessage("Annotation saved");
      setVisibleAnnotation(annotation);
      setShowAnnotate(false);
      setAnnotation(annotation);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to annotate");
    } finally {
      setIsAnnotating(false);
    }
  };

  const handleDismiss = async () => {
    setIsDismissing(true);
    setError(null);
    setMessage(null);
    try {
      await onDismiss(item.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not dismiss");
    } finally {
      setIsDismissing(false);
    }
  };

  const publishedLabel = formatPublishedAt(
    (item as { published_at?: string }).published_at,
  );

  const title = item.title || item.headline || `Story #${item.id}`;

  return (
    <article className="relative rounded-3xl border border-slate-100 bg-white px-5 py-4 shadow-sm ring-1 ring-slate-100 transition hover:-translate-y-[1px] hover:shadow-md">
      {publishedLabel ? (
        <div className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
          {publishedLabel}
        </div>
      ) : null}

      <div className="mt-2">
        <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
        {item.summary ? (
          <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-slate-600">
            {item.summary}
          </p>
        ) : null}
        {item.url ? (
          <a
            className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:text-emerald-800"
            href={item.url}
            target="_blank"
            rel="noreferrer"
          >
            Open story ↗
          </a>
        ) : null}
      </div>

      {(item.short_context || item.long_context) && (
        <div className="mt-3 rounded-2xl border border-slate-100 bg-slate-50/60 px-3 py-3">
          <div className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
            Context
          </div>
          <p className="mt-1 text-sm leading-relaxed text-slate-700">
            {showLongContext && item.long_context
              ? item.long_context
              : item.short_context || item.summary || "No context available."}
          </p>
          {item.long_context ? (
            <button
              className="mt-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
              onClick={() => setShowLongContext((prev) => !prev)}
            >
              {showLongContext ? "Hide long context" : "Show long context"}
            </button>
          ) : null}
        </div>
      )}

      {(item.tokens?.length || item.feed_categories?.length) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {item.feed_categories?.map((cat) => (
            <Chip key={`cat-${cat}`} label={cat} />
          ))}
          {item.tokens?.map((token) => (
            <Chip key={`token-${token}`} label={token} />
          ))}
        </div>
      )}

      {visibleAnnotation ? (
        <ExistingAnnotation text={visibleAnnotation} />
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          className="inline-flex items-center justify-center rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300"
          onClick={handleAdd}
          disabled={isBusy}
        >
          {isAdding ? "Adding..." : "Add to theses"}
        </button>
        <button
          className="inline-flex items-center justify-center rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:border-slate-100 disabled:text-slate-400"
          onClick={() => setShowAnnotate((prev) => !prev)}
          disabled={isBusy}
        >
          {visibleAnnotation ? "Edit annotation" : "Annotate"}
        </button>
        <button
          className="ml-auto inline-flex items-center justify-center rounded-full border border-transparent px-3 py-2 text-xs font-semibold text-slate-500 transition hover:text-rose-700 disabled:cursor-not-allowed disabled:text-slate-300"
          onClick={handleDismiss}
          disabled={isBusy}
        >
          {isDismissing ? "Dismissing..." : "Dismiss"}
        </button>
      </div>

      {showAnnotate ? (
        <div className="mt-3 space-y-2 rounded-2xl border border-slate-100 bg-slate-50/60 p-3">
          <textarea
            className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
            rows={3}
            placeholder="Capture your take..."
            value={annotation}
            onChange={(e) => setAnnotation(e.target.value)}
          />
          <div className="flex items-center gap-2">
            <button
              className="inline-flex items-center justify-center rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
              onClick={handleAnnotate}
              disabled={isBusy || !annotation.trim()}
            >
              {isAnnotating
                ? "Saving..."
                : visibleAnnotation
                  ? "Update annotation"
                  : "Save annotation"}
            </button>
            <button
              className="text-sm font-semibold text-slate-500 hover:text-slate-700"
              onClick={() => setShowAnnotate(false)}
              disabled={isBusy}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {message ? (
        <p className="mt-3 text-sm font-medium text-emerald-700">{message}</p>
      ) : null}
      {error ? (
        <p className="mt-3 text-sm font-medium text-rose-700">{error}</p>
      ) : null}
    </article>
  );
}

function ThesisCard({
  thesis,
  onNudge,
}: {
  thesis: Thesis;
  onNudge: (thesisId: number, feedback: string) => Promise<Thesis>;
}) {
  const [expanded, setExpanded] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const isLong = (thesis.body || "").length > 200;

  const handleSubmit = async () => {
    if (!feedback.trim()) return;
    setIsSubmitting(true);
    setError(null);
    setMessage(null);
    try {
      await onNudge(thesis.id, feedback);
      setMessage("Feedback sent");
      setFeedback("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send feedback");
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <article className="rounded-3xl border border-slate-100 bg-white px-5 py-4 shadow-sm ring-1 ring-slate-100">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
          Thesis #{thesis.id}
        </span>
        {isLong ? (
          <button
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded ? "Show less" : "Show more"}
          </button>
        ) : null}
      </div>
      <p
        className={`mt-2 text-sm leading-relaxed text-slate-800 ${
          !expanded && isLong ? "line-clamp-4" : ""
        }`}
      >
        {thesis.body}
      </p>

      <div className="mt-3 flex items-center gap-3">
        <button
          className="text-sm font-semibold text-emerald-700 transition hover:text-emerald-800 disabled:text-slate-400"
          onClick={() => setShowFeedback((prev) => !prev)}
          disabled={isSubmitting}
        >
          {showFeedback ? "Close update" : "Update"}
        </button>
        {message ? (
          <span className="text-sm font-medium text-emerald-700">{message}</span>
        ) : null}
        {error ? (
          <span className="text-sm font-medium text-rose-700">{error}</span>
        ) : null}
      </div>

      {showFeedback ? (
        <div className="mt-3 space-y-2 rounded-2xl border border-slate-100 bg-slate-50/80 p-3">
          <div className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
            Suggest an update
          </div>
          <textarea
            className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
            rows={3}
            placeholder="Share feedback to refine this thesis..."
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
          />
          <div className="flex items-center gap-2">
            <button
              className="inline-flex items-center justify-center rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300"
              onClick={handleSubmit}
              disabled={isSubmitting || !feedback.trim()}
            >
              {isSubmitting ? "Sending..." : "Send feedback"}
            </button>
            <button
              className="text-sm font-semibold text-slate-500 hover:text-slate-700"
              onClick={() => setShowFeedback(false)}
              disabled={isSubmitting}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </article>
  );
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="flex flex-col items-start gap-1 rounded-3xl border border-dashed border-slate-200 bg-white/60 px-4 py-5 text-left">
      <p className="text-base font-semibold text-slate-800">{title}</p>
      <p className="text-sm text-slate-600">{detail}</p>
    </div>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-3xl border border-rose-100 bg-rose-50 px-4 py-3">
      <div>
        <p className="text-sm font-semibold text-rose-800">Unable to load</p>
        <p className="text-sm text-rose-700">{message}</p>
      </div>
      <button
        className="rounded-full bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
        onClick={onRetry}
      >
        Retry
      </button>
    </div>
  );
}

function LoadingBlock({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="h-24 animate-pulse rounded-3xl bg-slate-100/80"
        />
      ))}
    </div>
  );
}

function ChatMessageRow({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  const label =
    message.role === "assistant"
      ? "Assistant"
      : message.role === "system"
        ? "System"
        : "You";

  return (
    <div className="flex items-start gap-3">
      <div
        className={`mt-1 h-7 w-7 shrink-0 rounded-full text-center text-xs font-semibold leading-7 ${
          isUser ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-700"
        }`}
      >
        {label[0]}
      </div>
      <div>
        <div className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
          {label}
        </div>
        <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-900">
          {message.content}
        </p>
      </div>
    </div>
  );
}

export default function Home() {
  const [feed, setFeed] = useState<NewsItem[]>([]);
  const [theses, setTheses] = useState<Thesis[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatError, setChatError] = useState<string | null>(null);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [isLoadingFeed, setIsLoadingFeed] = useState(false);
  const [isLoadingTheses, setIsLoadingTheses] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [thesesError, setThesesError] = useState<string | null>(null);

  const loadFeed = useCallback(async () => {
    setIsLoadingFeed(true);
    setFeedError(null);
    try {
      const data = await fetchFeed();
      setFeed(data);
    } catch (err) {
      setFeedError(
        err instanceof Error ? err.message : "Unable to load feed right now.",
      );
    } finally {
      setIsLoadingFeed(false);
    }
  }, []);

  const loadTheses = useCallback(async () => {
    setIsLoadingTheses(true);
    setThesesError(null);
    try {
      const data = await fetchTheses();
      setTheses(data);
    } catch (err) {
      setThesesError(
        err instanceof Error ? err.message : "Unable to load theses right now.",
      );
    } finally {
      setIsLoadingTheses(false);
    }
  }, []);

  useEffect(() => {
    loadFeed();
    loadTheses();
  }, [loadFeed, loadTheses]);

  const applyThesisUpdate = useCallback(
    (response: AnnotateResponse) => {
      setTheses((prev) => mergeThesesFromResponse(prev, response));
    },
    [setTheses],
  );

  const handleAnnotate = useCallback(
    async (story: number, annotation: string) => {
      const resp = await annotateStory({ story, annotation });
      applyThesisUpdate(resp);
    },
    [applyThesisUpdate],
  );

  const handleAdd = useCallback(
    async (story: number) => {
      const resp = await annotateStory({ story, annotation: "" });
      applyThesisUpdate(resp);
    },
    [applyThesisUpdate],
  );

  const handleDismiss = useCallback(async (story: number) => {
    await annotateStory({ story, type: "archive" });
    setFeed((prev) => prev.filter((item) => item.id !== story));
  }, []);

  const handleNudge = useCallback(
    async (thesisId: number, feedback: string) => {
      const resp = await nudgeThesis({ thesis: thesisId, feedback });
      setTheses((prev) => replaceThesis(prev, resp.updatedThesis));
      return resp.updatedThesis;
    },
    [],
  );

  const handleSendChat = useCallback(async () => {
    if (!chatInput.trim()) return;
    const userMessage: ChatMessage = {
      role: "user",
      content: chatInput.trim(),
    };

    const priorMessages = chatMessages;
    const optimisticHistory = [...priorMessages, userMessage];

    setChatMessages(optimisticHistory);
    setChatInput("");
    setChatError(null);
    setIsSendingChat(true);

    try {
      const resp = await sendChatMessage({
        messages: priorMessages,
        message: userMessage.content,
      });
      setChatMessages(resp.messages || optimisticHistory);
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : "Unable to send chat message.",
      );
      setChatMessages(optimisticHistory);
    } finally {
      setIsSendingChat(false);
    }
  }, [chatInput, chatMessages]);

  const feedContent = useMemo(() => {
    if (isLoadingFeed) return <LoadingBlock />;
    if (feedError) return <ErrorState message={feedError} onRetry={loadFeed} />;
    if (!feed.length)
      return (
        <EmptyState
          title="No stories available."
          detail="When new items arrive, they will show up here."
        />
      );
    return (
      <div className="space-y-4">
        {feed.map((item) => (
          <FeedCard
            key={item.id}
            item={item}
            onAdd={handleAdd}
            onAnnotate={handleAnnotate}
            onDismiss={handleDismiss}
          />
        ))}
      </div>
    );
  }, [
    feed,
    feedError,
    handleAdd,
    handleAnnotate,
    handleDismiss,
    isLoadingFeed,
    loadFeed,
  ]);

  const thesesContent = useMemo(() => {
    if (isLoadingTheses) return <LoadingBlock count={2} />;
    if (thesesError)
      return <ErrorState message={thesesError} onRetry={loadTheses} />;
    if (!theses.length)
      return (
        <EmptyState
          title="No theses yet."
          detail="Add or annotate a story to generate your first thesis."
        />
      );
    return (
      <div className="space-y-3">
        {theses.map((thesis) => (
          <ThesisCard key={thesis.id} thesis={thesis} onNudge={handleNudge} />
        ))}
      </div>
    );
  }, [handleNudge, isLoadingTheses, thesesError, loadTheses, theses]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50 to-white text-slate-900">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col gap-6 px-4 py-8 md:px-10 md:py-12">
        <header className="rounded-3xl bg-white/80 p-6 shadow-sm ring-1 ring-slate-200 backdrop-blur">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
            Thesis
          </p>
          <div className="mt-1 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <h1 className="text-3xl font-semibold text-slate-900 md:text-4xl">
              Turn your news stream into living theses.
            </h1>
            <p className="text-sm text-slate-600">
              Browse stories, capture your take, and keep theses updated.
            </p>
          </div>
        </header>

        <div className="grid flex-1 gap-6 md:grid-cols-[1.6fr_1fr]">
          <ColumnShell
            title="News Feed"
            description="Recent stories from the ingest pipeline."
          >
            {feedContent}
          </ColumnShell>
          <ColumnShell
            title="Theses"
            description="AI-generated theses updated as you work with stories."
          >
            {thesesContent}
          </ColumnShell>
        </div>

        <section className="rounded-3xl bg-white/80 p-6 shadow-sm ring-1 ring-slate-200 backdrop-blur">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.14em] text-emerald-700">
                  Chat
                </p>
                <p className="text-sm text-slate-600">
                  Ask follow-ups or collaborate with the assistant.
                </p>
              </div>
              <div className="flex items-center gap-3">
                {chatError ? (
                  <p className="text-sm font-semibold text-rose-700">
                    {chatError}
                  </p>
                ) : null}
                <button
                  className="text-sm font-semibold text-slate-500 hover:text-slate-700 disabled:text-slate-300"
                  onClick={() => {
                    setChatMessages([]);
                    setChatError(null);
                  }}
                  disabled={isSendingChat || chatMessages.length === 0}
                >
                  Clear chat
                </button>
              </div>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-[1fr]">
              <div className="max-h-80 overflow-y-auto rounded-2xl border border-slate-100 bg-slate-50/60 px-4 py-3 space-y-4">
                {chatMessages.length ? (
                  chatMessages.map((msg, idx) => (
                  <ChatMessageRow key={idx} message={msg} />
                ))
              ) : (
                <p className="text-sm text-slate-500">
                  No messages yet. Start a chat below.
                </p>
              )}
            </div>
            <div className="space-y-2">
              <textarea
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
                rows={3}
                placeholder="Type a message..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
              />
              <div className="flex items-center justify-between">
                <button
                  className="inline-flex items-center justify-center rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300"
                  onClick={handleSendChat}
                  disabled={isSendingChat || !chatInput.trim()}
                >
                  {isSendingChat ? "Sending..." : "Send"}
                </button>
                <p className="text-xs text-slate-500">
                  Endpoint: /webhook/chat
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
