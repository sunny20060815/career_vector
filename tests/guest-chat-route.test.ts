import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ server: vi.fn(), parse: vi.fn(), write: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createServerSupabaseClient: mocks.server }));
vi.mock("@/lib/evidence", () => ({ parseCareerQuestionFromCatalog: mocks.parse, retrieveCareerEvidence: vi.fn(async () => ({ recognizedSkills: [], targetOccupationSkills: [], majorDestinations: [] })) }));
vi.mock("@/lib/deepseek", () => ({ planCareerQuestion: vi.fn(async () => ({ answerStyle: "explanation" })), writeCareerAnswer: mocks.write }));
vi.mock("@/lib/query", () => ({ mergeCareerQueryContext: (query: unknown) => query }));
vi.mock("@/lib/career-presentation", () => ({ buildEvidencePreview: () => ({}), buildSuggestedQuestions: () => [], formatFallbackCareerAnswer: () => "fallback", formatNoDataCareerAnswer: () => "no-data" }));
import { POST } from "@/app/api/chat/route";

describe("guest chat privacy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.parse.mockResolvedValue({ occupationKeywords: [] });
    mocks.write.mockResolvedValue({ answer: "test answer", suggestedQuestions: [] });
  });
  it("answers without a login or account database access", async () => {
    const response = await POST(new Request("https://www.zhivector.com/api/chat", { method: "POST", body: JSON.stringify({ question: "Excel需求如何？", previousQuestion: "我会SQL" }) }));
    expect(await response.text()).toContain('"answer":"test answer"');
    expect(mocks.server).not.toHaveBeenCalled();
    expect(mocks.parse).toHaveBeenCalledWith("我会SQL");
  });
  it("rejects account conversation IDs before any work", async () => {
    const response = await POST(new Request("https://www.zhivector.com/api/chat", { method: "POST", body: JSON.stringify({ question: "继续", conversationId: "another-users-conversation" }) }));
    expect(response.status).toBe(403);
    expect(mocks.server).not.toHaveBeenCalled();
    expect(mocks.write).not.toHaveBeenCalled();
  });
});
