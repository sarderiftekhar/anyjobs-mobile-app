import { useCallback, useEffect, useRef, useState } from "react";
import { storage } from "../../lib/storage";
import { useAuthStore } from "../../stores/authStore";

/**
 * On-device persistence for Interview Prep (checklist + answer drafts), like
 * the website's localStorage InterviewPrepService. Nothing is sent to the server.
 *
 * The app's only storage is expo-secure-store (src/lib/storage.ts), which is
 * meant for values up to 2048 bytes. So:
 * - the checklist is one small JSON value;
 * - each answer is split into chunks of CHUNK_CHARS UTF-16 units (at most
 *   3 UTF-8 bytes each, so ≤ 1800 bytes per chunk) under its own keys, with
 *   a small meta value holding the chunk count, score and save time.
 *
 * Keys are scoped by user id so two accounts on one phone don't share drafts.
 * SecureStore keys may only contain letters, digits, ".", "-" and "_".
 */

const CHUNK_CHARS = 600;
/** Longest answer kept (chars) — at most 9 chunks. */
export const MAX_ANSWER_CHARS = 5000;

function safe(part: string | number): string {
  return String(part).replace(/[^A-Za-z0-9._-]/g, "_");
}

function prefix(userId: number | string | undefined): string {
  return `ip.${safe(userId ?? "anon")}`;
}

// Writes run one after another so a chunked draft is never interleaved
// with a newer save of the same answer.
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const next = queue.then(job, job);
  queue = next.catch(() => undefined);
  return next;
}

async function readJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await storage.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- checklist

export interface ChecklistState {
  done: string[];
  step: number;
}

export function useChecklistState() {
  const userId = useAuthStore((s) => s.user?.id);
  const key = `${prefix(userId)}.cl`;
  const [state, setState] = useState<ChecklistState>({ done: [], step: 0 });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoaded(false);
    readJson<ChecklistState>(key).then((saved) => {
      if (!alive) return;
      if (saved && Array.isArray(saved.done)) {
        setState({ done: saved.done, step: Number(saved.step) || 0 });
      }
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, [key]);

  const update = useCallback(
    (next: ChecklistState) => {
      setState(next);
      enqueue(() => storage.set(key, JSON.stringify(next))).catch(() => undefined);
    },
    [key],
  );

  return { state, update, loaded };
}

// ------------------------------------------------------------------- drafts

interface DraftMeta {
  n: number;
  score?: number;
  updatedAt: string;
}

export interface Draft {
  answer: string;
  score?: number;
  updatedAt: string;
}

async function loadDraft(base: string): Promise<Draft | null> {
  const meta = await readJson<DraftMeta>(base);
  if (!meta || typeof meta.n !== "number") return null;
  const parts: string[] = [];
  for (let i = 0; i < meta.n; i++) {
    parts.push((await storage.get(`${base}.${i}`)) ?? "");
  }
  return { answer: parts.join(""), score: meta.score, updatedAt: meta.updatedAt };
}

async function writeDraft(base: string, draft: Draft): Promise<void> {
  const previous = await readJson<DraftMeta>(base);
  const chunks: string[] = [];
  for (let i = 0; i < draft.answer.length; ) {
    let end = Math.min(i + CHUNK_CHARS, draft.answer.length);
    // Don't split an emoji (a UTF-16 surrogate pair) across two chunks.
    const last = draft.answer.charCodeAt(end - 1);
    if (end < draft.answer.length && last >= 0xd800 && last <= 0xdbff) end -= 1;
    chunks.push(draft.answer.slice(i, end));
    i = end;
  }
  for (let i = 0; i < chunks.length; i++) {
    await storage.set(`${base}.${i}`, chunks[i]);
  }
  const meta: DraftMeta = { n: chunks.length, score: draft.score, updatedAt: draft.updatedAt };
  await storage.set(base, JSON.stringify(meta));
  // Drop chunks left over from a longer earlier answer.
  for (let i = chunks.length; i < (previous?.n ?? 0); i++) {
    await storage.remove(`${base}.${i}`);
  }
}

/**
 * The saved draft for one question, with an autosaving setter (600 ms after
 * the last keystroke, like the website). A pending save is flushed when the
 * screen closes.
 */
export function useDraft(questionId: string, score: (answer: string) => number) {
  const userId = useAuthStore((s) => s.user?.id);
  const base = `${prefix(userId)}.d.${safe(questionId)}`;

  const [answer, setAnswerState] = useState("");
  const [savedScore, setSavedScore] = useState<number | undefined>(undefined);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const pending = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scoreRef = useRef(score);
  scoreRef.current = score;

  useEffect(() => {
    let alive = true;
    setLoaded(false);
    // Through the write queue, so a save still finishing from a moment ago
    // (e.g. reopening the same question quickly) completes before we read.
    enqueue(() => loadDraft(base))
      .catch(() => null)
      .then((draft) => {
        if (!alive) return;
        setAnswerState(draft?.answer ?? "");
        setSavedScore(draft?.score);
        setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, [base]);

  const flush = useCallback(
    (mounted: boolean) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      const value = pending.current;
      if (value === null) return;
      pending.current = null;
      const s = scoreRef.current(value);
      enqueue(() => writeDraft(base, { answer: value, score: s, updatedAt: new Date().toISOString() }))
        .then(() => mounted && setStatus("saved"))
        .catch(() => mounted && setStatus("error"));
      if (mounted) setSavedScore(s);
    },
    [base],
  );

  // Flush on unmount (or when the question changes).
  useEffect(() => () => flush(false), [flush]);

  const setAnswer = useCallback(
    (value: string) => {
      const next = value.slice(0, MAX_ANSWER_CHARS);
      setAnswerState(next);
      pending.current = next;
      setStatus("saving");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => flush(true), 600);
    },
    [flush],
  );

  return { answer, setAnswer, score: savedScore, loaded, status };
}
