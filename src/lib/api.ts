import {
  AnnotateRequest,
  AnnotateResponse,
  ApiError,
  ChatRequest,
  ChatResponse,
  GetFeedResponse,
  GetThesesResponse,
  NewsItem,
  NudgeRequest,
  NudgeResponse,
  Thesis,
} from "./types";

const BASE_URL = "https://app.agentblocks.space/webhook";
const CHAT_URL = "https://app.agentblocks.space/webhook/chat";

function assertNoError<T extends object>(payload: T | ApiError): T {
  if ("error" in payload) {
    throw new Error(payload.error || "Unexpected API error");
  }
  return payload as T;
}

export async function fetchFeed(): Promise<NewsItem[]> {
  const res = await fetch(`${BASE_URL}/thesis/feed`, { cache: "no-store" });
  const json = assertNoError<GetFeedResponse>(await res.json());
  return json.items || [];
}

export async function fetchTheses(): Promise<Thesis[]> {
  const res = await fetch(`${BASE_URL}/thesis/theses`, { cache: "no-store" });
  const json = assertNoError<GetThesesResponse>(await res.json());
  return json.theses || [];
}

export async function annotateStory(
  payload: AnnotateRequest,
): Promise<AnnotateResponse> {
  const res = await fetch(`${BASE_URL}/thesis/annotate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const json = assertNoError<AnnotateResponse>(await res.json());
  if (!("success" in json) || json.success !== true) {
    throw new Error("Annotation failed");
  }
  return json;
}

export async function nudgeThesis(
  payload: NudgeRequest,
): Promise<NudgeResponse> {
  const res = await fetch(`${BASE_URL}/thesis/nudge`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const json = assertNoError<NudgeResponse>(await res.json());
  if (!("success" in json) || json.success !== true) {
    throw new Error("Feedback failed");
  }
  return json;
}

export async function sendChatMessage(
  payload: ChatRequest,
): Promise<ChatResponse> {
  const res = await fetch(CHAT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = assertNoError<ChatResponse>(await res.json());
  if (!("success" in json) || json.success !== true) {
    throw new Error("Chat failed");
  }
  return json;
}
