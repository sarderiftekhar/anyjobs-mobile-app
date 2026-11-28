import type { ChecklistStep, InterviewQuestion, QuestionCategory } from "../types/interviewPrep";

/**
 * Built-in Interview Prep content, ported from the website
 * (resources/js/data/interview/*.ts and QuestionList.tsx). Keep in sync.
 */

export const QUESTION_CATEGORIES: { key: QuestionCategory; label: string }[] = [
  { key: "behavioral", label: "Behavioral" },
  { key: "role", label: "Role-specific" },
  { key: "company", label: "Company" },
  { key: "salary", label: "Salary & Offer" },
];

export const CATEGORY_KEYS: QuestionCategory[] = QUESTION_CATEGORIES.map((c) => c.key);

export function categoryLabel(key: QuestionCategory): string {
  return QUESTION_CATEGORIES.find((c) => c.key === key)?.label ?? key;
}

export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  { id: "beh-001", category: "behavioral", text: "Tell me about a time you faced a significant challenge at work." },
  { id: "beh-002", category: "behavioral", text: "Describe a situation where you had to work with a difficult stakeholder." },
  { id: "beh-003", category: "behavioral", text: "Give an example of when you took initiative to solve a problem." },
  { id: "beh-004", category: "behavioral", text: "Tell me about a time you failed and what you learned." },
  { id: "beh-005", category: "behavioral", text: "Describe a time you had to prioritize under tight deadlines." },

  { id: "role-001", category: "role", text: "Walk me through a project you are most proud of and your role in it." },
  { id: "role-002", category: "role", text: "How do you ensure code quality and maintainability over time?" },
  { id: "role-003", category: "role", text: "How do you collect user feedback and incorporate it into the roadmap?" },
  { id: "role-004", category: "role", text: "Describe your design process from brief to handoff." },
  { id: "role-005", category: "role", text: "How do you manage incidents and communicate with stakeholders?" },

  { id: "cmp-001", category: "company", text: "Why do you want to work at our company?" },
  { id: "cmp-002", category: "company", text: "Which of our products or initiatives excites you the most and why?" },
  { id: "cmp-003", category: "company", text: "How do you see yourself contributing to our mission?" },
  { id: "cmp-004", category: "company", text: "What would you change about our product and how would you approach it?" },
  { id: "cmp-005", category: "company", text: "Tell us what you know about our market and main competitors." },

  { id: "sal-001", category: "salary", text: "What are your salary expectations?" },
  { id: "sal-002", category: "salary", text: "If the budget is lower than expected, how would you approach the offer?" },
  { id: "sal-003", category: "salary", text: "How do you evaluate total compensation vs base salary?" },
  { id: "sal-004", category: "salary", text: "Are you considering other offers or timelines we should be aware of?" },
  { id: "sal-005", category: "salary", text: "What matters most to you besides compensation?" },
];

/** High-quality STAR samples for some questions; a STAR outline for the rest (as on the website). */
export function sampleAnswerFor(questionId: string): string {
  switch (questionId) {
    case "beh-002": // difficult stakeholder
      return `Situation: In a platform migration, a key stakeholder frequently changed requirements, creating delays and frustration across teams.
Task: As the project lead, I needed to stabilize expectations and keep delivery on track without harming the relationship.
Action: I held a reset workshop to align on goals, success metrics, and trade‑offs. I introduced a change‑request template with impact/effort scoring, set a weekly 15‑minute backlog review, and consolidated communication through a single channel. I also shared two small prototypes to gather concrete feedback early.
Result: Scope stabilised within two weeks, change requests dropped by 60%, and we shipped the MVP on time. The stakeholder later cited our clarity and communication as the reason collaboration improved.`;
    case "beh-004": // failure & learning
      return `Situation: I launched an internal tool without a proper pilot, and adoption stalled.
Task: Recover adoption and prevent repeat mistakes.
Action: I interviewed target users, identified missing permissions and unclear onboarding, added guided walkthroughs, and coordinated a pilot with two teams. We ran a retrospective and documented a rollout checklist.
Result: Weekly active users increased from 12 to 95 within a month and time‑to‑onboard dropped by 40%. I now use pilots and success metrics as a standard practice.`;
    case "role-002": // code quality
      return `Situation: Our service accumulated tech debt leading to flaky deployments.
Task: Improve reliability and maintainability without halting delivery.
Action: I added test coverage targets (70% → 85%), set up lint/type checks in CI, introduced ADRs for architectural decisions, and created a small refactor budget each sprint with pairing.
Result: Production incidents fell by 55% in 8 weeks, build time reduced by 20%, and onboarding a new dev took 3 days instead of 1 week.`;
    case "role-004": // design process
      return `Situation: Marketing needed a new onboarding flow to reduce drop‑off.
Task: Design and validate an experience that increases activation.
Action: I ran 10 user interviews, mapped the journey, prioritized friction points, and prototyped three variations. After A/B testing, we shipped a progressive form with inline tips and social sign‑in.
Result: Activation improved from 38% to 54% and support tickets dropped by 25% within a month.`;
    default:
      return `Situation: Briefly outline context and constraints.
Task: Clarify your responsibility and goal.
Action: Describe 2–4 concrete steps you took, including communication and collaboration.
Result: Quantify the outcome (%, time, money) and note one lesson.`;
  }
}

/**
 * Local answer score (0–100), ported verbatim from the website's
 * QuestionList.tsx scoreAnswer(): depth, STAR cues, metrics, collaboration,
 * reflection, and a small bump for role questions.
 */
export function scoreAnswer(text: string, category: string): number {
  const t = text.trim();
  if (!t) return 0;
  let score = 0;
  // Depth & structure
  const lengthPts = Math.min(40, Math.floor(t.length / 50)); // up to 40
  score += lengthPts;
  // STAR completeness (count cues)
  const cues = ["situation", "task", "action", "result"];
  const cueCount = cues.reduce((acc, c) => acc + (new RegExp(c, "i").test(t) ? 1 : 0), 0);
  score += cueCount * 10; // up to 40
  // Metrics & outcomes
  if (/[0-9]+%/.test(t)) score += 6;
  if (/\b\d+\s*(k|m)\b/i.test(t)) score += 4;
  if (/\b(weeks?|months?|years?)\b/i.test(t)) score += 4;
  if (/reduced|increased|grew|improved|decreased|cut|boosted/i.test(t)) score += 6;
  // Collaboration & stakeholders
  if (/stakeholder|customer|user|team|cross[- ]functional/i.test(t)) score += 6;
  // Reflection & learning
  if (/learn|retrospective|next time|improv/i.test(t)) score += 6;
  // Role relevance slight bump
  if (category === "role" && /design|build|ship|roadmap|deploy|code|prototype/i.test(t)) score += 4;
  return Math.min(100, score);
}

/** The website's step-by-step checklist (data/interview/checklist.ts). */
export const CHECKLIST_STEPS: ChecklistStep[] = [
  // Week Before
  { id: "research-company", title: "Research the company's mission, products, and recent news", section: "A Week Before" },
  { id: "study-role", title: "Study the job description and required skills", section: "A Week Before" },
  { id: "prepare-stories", title: "Draft 4–6 STAR stories for behavioral questions", section: "A Week Before" },
  { id: "mock-practice", title: "Do a mock interview with a friend", section: "A Week Before" },
  { id: "virtual-setup", title: "If virtual: ensure good Wi‑Fi and a clean background", section: "A Week Before" },
  // Day Before
  { id: "confirm-time", title: "Confirm the interview time and time zone", section: "The Day Before" },
  { id: "route-plan", title: "Plan travel route / add 10–15 min buffer (in‑person)", section: "The Day Before" },
  { id: "outfit-ready", title: "Prepare interview outfit (washed, ironed if needed)", section: "The Day Before" },
  { id: "review-answers", title: "Re‑read top questions and your key points", section: "The Day Before" },
  { id: "print-resume", title: "Ensure resume/portfolio links are ready", section: "The Day Before" },
  // Day Of
  { id: "camera", title: "Camera working", section: "Day Of" },
  { id: "microphone", title: "Microphone working", section: "Day Of" },
  { id: "environment", title: "Quiet, distraction‑free space", section: "Day Of" },
  { id: "portfolio", title: "Portfolio/links ready to share", section: "Day Of" },
  { id: "timing", title: "Join 5–10 minutes early", section: "Day Of" },
  { id: "notifications-off", title: "Silence phone and notifications", section: "Day Of" },
  { id: "water-notes", title: "Have water, pen, and notes ready", section: "Day Of" },
  // After
  { id: "thank-you", title: "Send a concise thank‑you note within 24 hours", section: "After the Interview" },
  { id: "reflect", title: "Write what went well and what to improve", section: "After the Interview" },
  { id: "follow-ups", title: "Track any promised follow‑ups or materials", section: "After the Interview" },
];

/** Mock interview: how many random questions per session (website: 8). */
export const MOCK_QUESTION_COUNT = 8;
