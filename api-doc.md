Base URL:\
`https://app.agentblocks.space/webhook`

All endpoints are under this base.

* * * * *

Types
-----

These are logical types; actual objects may have extra fields you can ignore or surface if useful.

`type NewsAnnotation = {
  type: string;        // e.g. "ANNOTATE"
  annotation: string;  // user's text
};

type NewsItem = {
  id: number;              // unique story id
  tokens: string[];        // tags/tokens, from CSV in backend
  sources: string[];       // source identifiers/domains
  feed_categories: string[]; // feed/category tags

  // Present only if an annotation exists for this story:
  annotation?: NewsAnnotation;

  // Other story-related fields may exist (title, url, summary, long_context, etc.)
  [key: string]: any;
};

type Thesis = {
  id: number;
  body: string;    // full thesis text

  // Other metadata columns may exist:
  [key: string]: any;
};

type ChatMessage = {
  role: "user" | "assistant" | "system";
  content: string;
  created_at?: string;
};`

* * * * *

4\. Nudge/update an existing thesis with feedback
-------------------------------------------------

### `POST /thesis/nudge`

Send user feedback on an existing thesis to get an updated version of that thesis.

**Request**

- Method: `POST`
- URL: `https://app.agentblocks.space/webhook/thesis/nudge`
- Headers: `Content-Type: application/json`
- Body:

`{
  "thesis": 1,
  "feedback": "Make this more concrete and focus on regulatory risk for stablecoins in the US."
}`

Type:

`type NudgeRequest = {
  thesis: number;   // Thesis.id
  feedback: string; // user's feedback on that thesis
};`

**Success response**

`{
  "success": true,
  "updatedThesis": {
    "id": 1,
    "body": "Rewritten thesis incorporating the user's feedback..."
    // ...other fields
  }
}`

Type:

`type NudgeResponse = {
  success: true;
  updatedThesis: Thesis;
};`

**Error response**

Same pattern as other endpoints:

`{ "error": "Missing thesis" }`

`{ "error": "Thesis not found" }`

Type:

`type NudgeError = ApiError;`

* * * * *

1\. Get news feed
-----------------

### `GET /thesis/feed`

Returns the news feed with any linked annotations.

**Request**

-   Method: `GET`

-   URL: `https://app.agentblocks.space/webhook/thesis/feed`

-   No body

-   No required query params

**Response**

`{
  "items": [
    {
      "id": 123,
      "tokens": ["AI", "ETH"],
      "sources": ["coindesk.com"],
      "feed_categories": ["markets"],
      "annotation": {
        "type": "ANNOTATE",
        "annotation": "My quick take on this story"
      }
      // ...other story fields
    }
  ]
}`

Type:

`type GetFeedResponse = {
  items: NewsItem[];
};`

* * * * *

2\. Get all theses
------------------

### `GET /thesis/theses`

Returns all current theses.

**Request**

-   Method: `GET`

-   URL: `https://app.agentblocks.space/webhook/thesis/theses`

-   No body

-   No required query params

**Response**

`{
  "theses": [
    {
      "id": 1,
      "body": "High-level thesis text about some theme"
      // ...other thesis fields
    }
  ]
}`

Type:

`type GetThesesResponse = {
  theses: Thesis[];
};`

* * * * *

3\. Annotate a story and update/create theses
---------------------------------------------

### `POST /thesis/annotate`

Takes a user annotation for a specific story id. Backend then either updates relevant thesis/theses or creates a new one.

**Request**

-   Method: `POST`

-   URL: `https://app.agentblocks.space/webhook/thesis/annotate`

-   Headers: `Content-Type: application/json`

-   Body:

`{
  "story": 123,
  "annotation": "User's annotation text for this story"
}`

Type:

`type AnnotateRequest = {
  story: number;      // must match an existing NewsItem.id
  annotation: string; // free-form text
};`

**Success responses**

There are two success shapes:

1.  Existing thesis/theses updated:

    `{
      "success": true,
      "updatedTheses": [
        {
          "id": 1,
          "body": "Updated thesis text"
          // ...other thesis fields
        }
      ]
    }`

2.  New thesis created:

    `{
      "success": true,
      "newTheses": [
        {
          "id": 2,
          "body": "Newly generated thesis text"
          // ...other thesis fields
        }
      ]
    }`

Type:

`type AnnotateResponse =
  | { success: true; updatedTheses: Thesis[]; newTheses?: never }
  | { success: true; newTheses: Thesis[]; updatedTheses?: never };`

**Error responses**

Errors are returned as JSON with an `error` field (HTTP status is still 200 from n8n's side):

Examples:

`{ "error": "Missing story" }`

`{ "error": "Story not found" }`

Type:

`type ApiError = {
  error: string;
};`

In practice, the client should check:

-   If `error` is present → treat as failure.

-   Else if `success === true` → check `updatedTheses` or `newTheses`.

* * * * *

5\. Chat with the assistant
---------------------------

### `POST /thesis/chat` (full URL: `https://app.agentblocks.space/webhook/chat`)

Send the latest user message along with prior chat history and receive an assistant reply.

**Request**

-   Method: `POST`
-   URL: `https://app.agentblocks.space/webhook/chat`
-   Headers: `Content-Type: application/json`
-   Body:

`{
  "messages": [
    { "role": "user", "content": "Earlier message" },
    { "role": "assistant", "content": "Earlier reply" }
  ],
  "message": "New user message text"
}`

Type:

`type ChatRequest = {
  messages: ChatMessage[]; // prior conversation
  message: string;         // new user message to send
};`

**Success response**

Backend echoes the conversation including the new assistant reply.

`{
  "success": true,
  "messages": [
    { "role": "user", "content": "Earlier message" },
    { "role": "assistant", "content": "Earlier reply" },
    { "role": "user", "content": "New user message text" },
    { "role": "assistant", "content": "Assistant reply text" }
  ]
}`

Type:

`type ChatResponse = {
  success: true;
  messages: ChatMessage[];
};`

**Error response**

`{ "error": "Missing message" }`

`{ "error": "Backend unavailable" }`

Type: `type ChatError = ApiError;`
