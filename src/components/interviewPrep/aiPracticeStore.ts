import { create } from "zustand";
import type { InterviewQuestion, PracticeSet, QuestionCategory } from "../../types/interviewPrep";
import { CATEGORY_KEYS } from "../../data/interviewQuestions";

/**
 * The AI practice set the candidate is looking at, kept in memory so the
 * question screen can open one of its questions. Not saved on the device: a
 * set is up to ~60 KB (30 sample answers), far past SecureStore's per-value
 * limit, and the server keeps every set, so asking again is quick.
 */
interface AiPracticeState {
  industryName: string | null;
  questions: InterviewQuestion[];
  setFromResponse: (set: PracticeSet, fallbackName: string, fallbackId: string | number) => number;
  clear: () => void;
}

export const useAiPracticeStore = create<AiPracticeState>((set) => ({
  industryName: null,
  questions: [],
  setFromResponse: (data, fallbackName, fallbackId) => {
    const industryId = data.industry?.id ?? fallbackId;
    const questions: InterviewQuestion[] = data.questions
      .filter((q) => q && typeof q.question === "string" && q.question.trim() !== "")
      .map((q, i) => ({
        // Same id scheme as the website, so drafts stay per industry set.
        id: `ai-${industryId}-${q.id ?? `q${i + 1}`}`,
        category: (CATEGORY_KEYS as string[]).includes(q.category)
          ? (q.category as QuestionCategory)
          : "role",
        text: q.question,
        sampleAnswer: q.sample_answer ?? "",
      }));
    set({ industryName: data.industry?.name ?? fallbackName, questions });
    return questions.length;
  },
  clear: () => set({ industryName: null, questions: [] }),
}));
