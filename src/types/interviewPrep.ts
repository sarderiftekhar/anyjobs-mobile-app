/** Interview Prep (candidate). Mirrors the website's interview-prep page. */

export type QuestionCategory = "behavioral" | "role" | "company" | "salary";

export interface InterviewQuestion {
  id: string;
  category: QuestionCategory;
  text: string;
  /** Set for AI practice questions; built-in questions use sampleAnswerFor(). */
  sampleAnswer?: string;
}

export interface ChecklistStep {
  id: string;
  title: string;
  section: "A Week Before" | "The Day Before" | "Day Of" | "After the Interview";
}

/** GET /candidate/interview-prep/industries → data[] */
export interface PracticeIndustry {
  value: string | number;
  label: string;
}

/** One AI question, as InterviewPracticeService saves it. */
export interface PracticeQuestion {
  /** "q1", "q2", … (unique within a set). */
  id: string;
  /** behavioral | role | company | salary (anything else is shown as role). */
  category: string;
  question: string;
  sample_answer: string;
}

/** POST /candidate/interview-prep/practice-questions (same JSON as the website). */
export interface PracticeSet {
  industry: { id: number | string; name: string } | null;
  questions: PracticeQuestion[];
}
