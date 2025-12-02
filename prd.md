Product Spec: "Thesis" Single-Page Next.js Frontend
===================================================

1\. Goal and Scope
------------------

Build a **single-page**, **public** Next.js frontend for the "Thesis" app.

-   Single route: `/`

-   Two-column layout:

    -   **Left column:** News feed (stories)

    -   **Right column:** Theses (AI-generated/maintained)

-   Users can:

    -   Browse recent news items

    -   Add a story to theses (with or without annotation)

    -   Annotate a story (free-text)

    -   Dismiss/archive a story via backend

    -   Give feedback on an existing thesis to update it

    -   Chat with the assistant in-page
-   No authentication in this version.

-   Knowledge graph UI is explicitly out of scope for v1.

The backend API is defined in `api-doc.md`. This spec describes how the frontend uses it; the coding agent should refer to that doc for exact schemas.

* * * * *

2\. Tech Stack
--------------

-   **Framework:** Next.js 14+ with App Router (TypeScript).

-   **UI:** React 18.

-   **Styling:** Tailwind CSS (preferred).

-   **Data fetching:** `fetch` (or a light wrapper); no need for React Query in v0.

-   **Rendering:**

    -   One page component at `/` that fetches:

        -   `/thesis/feed` (news)

        -   `/thesis/theses` (theses)

        -   Supports posting feedback to `/thesis/nudge` to update a thesis

        -   Supports chat via `/webhook/chat`
    -   Fetch can be client-side for simplicity.

* * * * *

3\. Layout
----------

### 3.1 Overall Structure

Single page with a header and a two-column body.

**Desktop (≥ md):**

-   Header at the top with:

    -   App name: "Thesis"

    -   Subtitle: "Turn your news stream into living theses."

-   Below header: two columns inside a flex container:

    -   Left: News Feed (≈ 60--65% width)

    -   Right: Theses (≈ 35--40% width)

-   Each column scrolls vertically within the viewport (`overflow-y: auto`).

**Mobile (< md):**

-   Stack vertically:

    -   News Feed section

    -   Theses section

* * * * *

4\. Data Model (Frontend View)
------------------------------

Use the backend types, but conceptually:

`type NewsItem = {
  id: number;
  title?: string;
  headline?: string;
  summary?: string;
  url?: string;
  published_at?: string;
  // backend-specific fields (sources, feed_categories, etc.) can be shown if useful
  annotation?: {
    type: string;
    annotation: string;
  } | null;
};

type Thesis = {
  id: number;
  body: string;  // main thesis text from backend
  // possibly additional fields (title, metadata) as defined in api-doc.md
};`

No persistent client-side dismiss state; dismiss/archival goes through the backend.

* * * * *

5\. API Usage
-------------

Base URL: from backend doc (e.g. `https://app.agentblocks.space/webhook`).

Endpoints that the frontend must use:

1.  `GET /thesis/feed`

    -   Returns list of news items.

2.  `GET /thesis/theses`

    -   Returns list of theses.

3.  `POST /thesis/annotate`

    -   Used for:

        -   Add to theses with annotation

        -   Add to theses without annotation

        -   Archive/dismiss

4.  `POST /thesis/nudge`

    -   Used for:

        -   Send feedback on a thesis and receive an updated thesis

5.  `POST /webhook/chat`

    -   Used for:

        -   Send chat messages and receive assistant replies
### 5.1 Fetch Feed

-   On page load, call `GET /thesis/feed`.

-   Store the returned list in React state: `feed`.

### 5.2 Fetch Theses

-   On page load, call `GET /thesis/theses`.

-   Store returned list in state: `theses`.

### 5.3 Annotate / Add to Theses

Use `POST /thesis/annotate`.

#### "Annotate" action

-   Body:

    `{
      "story": <NewsItem.id>,
      "annotation": "<user text>"
    }`

-   Response:

    -   May include new and/or updated theses (per backend doc).

-   Frontend behavior:

    -   On success:

        -   Merge returned theses into local `theses` state:

            -   Replace existing by `id`

            -   Append new ones

    -   Show a small confirmation (e.g. "Annotation saved").

#### "Add to theses" (quick-add, no annotation text)

-   Still call `POST /thesis/annotate`.

-   Body:

    `{
      "story": <NewsItem.id>,
      "annotation": ""
    }`

-   Response handling identical to "Annotate".

### 5.4 Dismiss / Archive Story (No localStorage)

**Important change:**

-   Dismissing a story is done via the same endpoint, with a different payload.

-   Body:

    `{
      "story": <NewsItem.id>,
      "type": "archive"
    }`

-   Behavior:

    -   POST to `/thesis/annotate` with the payload above.

    -   On success:

        -   Remove that `NewsItem` from the `feed` state on the frontend.

    -   On failure:

        -   Do not remove from the feed.

        -   Show an inline error message near the card or at top of the feed.

No localStorage or other local persistence for dismissing. The visible feed is controlled by the backend's response and the frontend's state.

* * * * *

6\. UX Details
--------------

### 6.1 Left Column: News Feed

#### Components

1.  **FeedHeader**

    -   Title: "News Feed"

    -   Small description: "Recent stories from the ingest pipeline."

2.  **FeedList**

    -   Maps over `feed: NewsItem[]`.

    -   Each item is a **FeedCard**.

3.  **FeedCard**

Layout for each story:

-   Top row:

    -   Source + published time (if available).

-   Content:

    -   Headline/title.

    -   Summary (line-clamped).

    -   Optional link icon/button to open `url` in a new tab.

-   Optional section:

    -   If backend sends an existing annotation, show small "Existing annotation" text.

Actions (three buttons):

1.  **Add to theses**

    -   Button text: "Add to theses"

    -   On click:

        -   Disable button + show spinner while request is in-flight.

        -   Call `POST /thesis/annotate` with `{"story": id, "annotation": ""}`.

        -   On success:

            -   Update `theses` state using response.

            -   Show small confirmation (e.g. checkmark or "Added").

        -   On error:

            -   Show error text under the buttons.

2.  **Annotate**

    -   Button text: "Annotate"

    -   On click:

        -   Expand an inline section below the card:

            -   `<textarea>` for annotation text.

            -   "Save annotation" button.

    -   On "Save annotation":

        -   Call `POST /thesis/annotate` with `{"story": id, "annotation": "<user text>"}`.

        -   Loading state on the button.

        -   On success:

            -   Clear textarea and collapse (or leave it open with the text shown).

            -   Update `theses` state using response.

        -   On error:

            -   Surface error under textarea.

3.  **Dismiss**

    -   Small "Dismiss" button or icon (e.g. X) aligned right.

    -   On click:

        -   Call `POST /thesis/annotate` with:

            `{
              "story": <NewsItem.id>,
              "type": "archive"
            }`

        -   While loading:

            -   Disable the button; optionally show spinner.

        -   On success:

            -   Remove this story from `feed` state so it disappears.

        -   On error:

            -   Keep story visible.

            -   Show error text (e.g. "Couldn't archive this story. Try again.").

#### Empty/Loading/Error States

-   **Loading:**

    -   Skeleton cards or "Loading news..." text.

-   **Error (GET /thesis/feed):**

    -   Show error message: "Unable to load feed." and a "Retry" button.

-   **No stories:**

    -   "No stories available."

* * * * *

### 6.2 Right Column: Theses

#### Components

1.  **ThesesHeader**

    -   Title: "Theses"

    -   Subtext: "AI-generated theses updated as you work with stories."

2.  **ThesesList**

    -   Maps over `theses: Thesis[]`.

    -   Each thesis is a **ThesisCard**.

3.  **ThesisCard**

-   Show:

    -   Main text `thesis.body` as the primary content.

-   If long:

    -   Use line clamp in collapsed state.

    -   "Show more" link expands to full text and toggles to "Show less".

-   Optionally display:

    -   `id` in small muted text.

    -   Any other metadata if backend provides (e.g. "Last updated").

#### States

-   **Loading:**

    -   "Loading theses..." or skeleton cards.

-   **Error (GET /thesis/theses):**

    -   Error text + "Retry" button.

-   **Empty:**

    -   "No theses yet. Add or annotate a story from the feed to start generating them."

* * * * *

### 6.3 Bottom: Chat

-   Layout: Section at the bottom of the page spanning the full content width with its own card.

-   Components:

    -   Chat history (scrollable). Each `ChatMessage` shows role label and message content.

    -   Compose area: textarea + "Send" button.

-   Behavior:

    -   User types in compose and clicks "Send".

    -   POST to `/webhook-test/chat` with previous messages and the new user message.

    -   On success: render returned messages (assumed to include new assistant reply) and clear the input.

    -   On error: show inline error and keep history unchanged.

7\. State Management
--------------------

Minimal React state in the main page component:

`const [feed, setFeed] = useState<NewsItem[]>([]);
const [theses, setTheses] = useState<Thesis[]>([]);
const [isLoadingFeed, setIsLoadingFeed] = useState(false);
const [isLoadingTheses, setIsLoadingTheses] = useState(false);
const [feedError, setFeedError] = useState<string | null>(null);
const [thesesError, setThesesError] = useState<string | null>(null);
const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
const [isSendingChat, setIsSendingChat] = useState(false);
const [chatError, setChatError] = useState<string | null>(null);`

### 7.1 Initial Load

-   On mount:

    -   Set `isLoadingFeed = true`, `isLoadingTheses = true`.

    -   Fetch feed and theses.

    -   On success, set state and clear errors.

    -   On failure, set relevant error messages.

### 7.2 On Annotate / Add to Theses

-   For `POST /thesis/annotate` (annotation or quick-add):

    -   On success:

        -   Use the response to update `theses` state:

            -   Replace any theses with matching IDs.

            -   Append new ones.

    -   Optionally, if backend does not return full new state, you can re-fetch `/thesis/theses` after a successful annotate call.

### 7.3 On Thesis Feedback / Update

-   For `POST /thesis/nudge` with `{ thesis, feedback }`:

    -   On success:

        -   Replace the matching thesis in `theses` state with `updatedThesis`.

    -   On error:

        -   Show inline error on the thesis card and do not change state.

### 7.4 On Chat

-   For `POST /webhook-test/chat` with `{ messages, message }`:

    -   On send:

        -   Append the user message locally for immediate feedback.

    -   On success:

        -   Replace `chatMessages` with the returned `messages` array (expected to include the assistant reply).

    -   On error:

        -   Keep existing history, surface an inline error, and allow re-send.

### 7.5 On Dismiss / Archive

-   For `POST /thesis/annotate` with `{story, type: "archive"}`:

    -   On success:

        -   Filter `feed` state to remove the corresponding `NewsItem`.

    -   On error:

        -   Show inline error; keep feed unchanged.

No client-side persistence of dismiss state beyond in-memory React state.

* * * * *

8\. Error Handling
------------------

-   Any API response containing an error (per backend doc) should be treated as failure.

-   Show concise error messages near where the action originated:

    -   Under card for annotate/add/dismiss errors.

    -   At column top for initial load errors.

-   Retry behavior:

    -   For initial loads, a "Retry" button that re-calls the GET endpoints.

    -   For actions, user can click the button again after errors.
