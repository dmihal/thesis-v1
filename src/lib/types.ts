export type NewsAnnotation = {
  type: string;
  annotation: string;
};

export type NewsItem = {
  id: number;
  tokens?: string[];
  sources?: string[];
  feed_categories?: string[];
  title?: string;
  headline?: string;
  summary?: string;
  short_context?: string;
  long_context?: string;
  url?: string;
  published_at?: string;
  annotation?: NewsAnnotation | null;
  [key: string]: unknown;
};

export type Thesis = {
  id: number;
  body: string;
  [key: string]: unknown;
};

export type GetFeedResponse = {
  items: NewsItem[];
};

export type GetThesesResponse = {
  theses: Thesis[];
};

export type AnnotateRequest =
  | {
      story: number;
      annotation: string;
    }
  | {
      story: number;
      type: "archive";
    };

export type AnnotateResponse =
  | { success: true; updatedTheses: Thesis[]; newTheses?: never }
  | { success: true; newTheses: Thesis[]; updatedTheses?: never };

export type ApiError = {
  error: string;
};

export type NudgeRequest = {
  thesis: number;
  feedback: string;
};

export type NudgeResponse = {
  success: true;
  updatedThesis: Thesis;
};

export type ChatMessage = {
  role: "user" | "assistant" | "system";
  content: string;
  created_at?: string;
};

export type ChatRequest = {
  messages: ChatMessage[];
  message: string;
};

export type ChatResponse = {
  success: true;
  messages: ChatMessage[];
};
