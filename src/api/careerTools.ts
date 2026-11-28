import apiClient from "./client";
import type { ApiResponse } from "../types/api";
import type { Course, CareerPath, InterviewPrep } from "../types/profileExtras";
import type { PracticeIndustry, PracticeSet } from "../types/interviewPrep";

export const careerToolsApi = {
  courses: () =>
    apiClient.get<ApiResponse<Course[]>>("/candidate/courses").then((r) => r.data.data ?? []),

  careerPath: () =>
    apiClient.get<ApiResponse<CareerPath>>("/candidate/career-path").then((r) => r.data.data!),

  interviewPrep: () =>
    apiClient
      .get<ApiResponse<InterviewPrep>>("/candidate/interview-prep")
      .then((r) => r.data.data!),

  /** Industries for AI practice questions. */
  interviewPrepIndustries: () =>
    apiClient
      .get<ApiResponse<PracticeIndustry[]>>("/candidate/interview-prep/industries")
      .then((r) => r.data.data ?? []),

  /**
   * AI practice questions for one industry: the saved set, or a new one the
   * AI writes (four AI calls, ~30-60 s), hence the long timeout.
   * 403 upgrade_required when the plan doesn't include it.
   */
  practiceQuestions: (industry: PracticeIndustry["value"]) =>
    apiClient
      .post<PracticeSet | ApiResponse<PracticeSet>>(
        "/candidate/interview-prep/practice-questions",
        { industry },
        { timeout: 120_000 },
      )
      .then((r): PracticeSet => {
        // Same JSON as the website ({ industry, questions }); also accept
        // the usual { success, data } envelope.
        const body: any = r.data;
        const set = Array.isArray(body?.questions) ? body : body?.data;
        return {
          industry: set?.industry ?? null,
          questions: Array.isArray(set?.questions) ? set.questions : [],
        };
      }),
};
