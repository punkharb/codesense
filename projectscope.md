# CodeSense — Build Spec (2026 Modern Stack)

> Functional requirements + recommended stack trending in 2026
> Local-only, single-user, no auth, no deploy

---

## 1. What to Build

A web app that:

1. Displays a coding problem with context (project type, priority, constraints)
2. Shows 3 different code solutions (stored in static files)
3. Lets the user pick the best one and write their reasoning
4. Sends reasoning to AI for scoring against a rubric
5. Shows score + breakdown + feedback
6. Stores attempt history

**Constraints:** Local-only, single-user (localStorage), desktop-first, dark theme

---

## 2. Recommended Stack

```
┌─────────────────────────────────────────────┐
│  Vite 6 + React 19 + TypeScript             │  ← Frontend
│  shadcn/ui + Tailwind CSS v4                │  ← UI
│  TanStack Query                             │  ← Data fetching
│  Monaco Editor (@monaco-editor/react)       │  ← Code display
├─────────────────────────────────────────────┤
│  Hono                                       │  ← Backend
│  Drizzle ORM + better-sqlite3               │  ← Database
│  Vercel AI SDK                              │  ← AI abstraction
├─────────────────────────────────────────────┤
│  pnpm (workspace)                           │  ← Package manager
│  TypeScript strict mode                     │  ← Type safety
└─────────────────────────────────────────────┘
```

**Why this stack:**

| Choice             | Why                                                        |
| ------------------ | ---------------------------------------------------------- |
| **Vite 6**         | Fast HMR, perfect for SPA, no SEO needs                    |
| **shadcn/ui**      | Copy-paste components, no lock-in, dark mode ready         |
| **Tailwind v4**    | Faster build, simpler CSS-first config                     |
| **Hono**           | Portable across runtimes (Node/Bun/Cloudflare)             |
| **Drizzle**        | Lighter than Prisma, SQL-first, type-safe                  |
| **TanStack Query** | Auto loading/error/cache, no Redux needed                  |
| **Vercel AI SDK**  | Swap providers (Anthropic/OpenAI/Ollama) without rewriting |

---

## 3. Folder Structure

```
codesense/
├── apps/
│   ├── web/                    # Vite + React frontend
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   └── ui/         # shadcn components
│   │   │   ├── pages/
│   │   │   ├── lib/
│   │   │   ├── hooks/
│   │   │   └── App.tsx
│   │   ├── index.html
│   │   ├── tailwind.config.ts
│   │   └── package.json
│   └── api/                    # Hono backend
│       ├── src/
│       │   ├── routes/
│       │   ├── services/
│       │   ├── db/
│       │   │   ├── schema.ts   # Drizzle schema
│       │   │   └── client.ts
│       │   └── index.ts
│       └── package.json
├── packages/
│   └── shared/                 # Shared types
│       └── src/types.ts
├── data/
│   ├── problems/               # JSON files
│   └── codesense.db
├── pnpm-workspace.yaml
└── package.json
```

---

## 4. Data Models

### Problem (static JSON)

- `id`, `title`, `difficulty`, `tags`
- `context` — project, priority, constraints
- `description` + examples
- `solutions` — 3 versions with code + complexity info
- `rubric` — best solution + key insights (server-side only)

### Attempt (DB row via Drizzle)

- `id`, `sessionId`, `problemId`
- `selectedSolution`, `reasoning`
- `score`, `rubricMatches` (JSON), `feedback`
- `createdAt`

> You design the exact schema — feel free to add or remove fields as needed.

---

## 5. API Endpoints

- `GET /api/problems` — list (no rubric exposed)
- `GET /api/problems/:id` — full problem (no rubric exposed)
- `POST /api/judge` — submit reasoning, get score
- `GET /api/history` — past attempts by sessionId

---

## 6. UI Pages

- **Home** — problem list with filters
- **Judge** — context card + problem + 3 solutions + reasoning input
- **Result** — score + rubric breakdown + AI feedback
- **History** — past attempts (sidebar or separate page)

---

## 7. AI Layer Design

Use **Vercel AI SDK** as the abstraction layer:

```typescript
// services/ai.ts (interface only — implementation by you)

interface AIService {
  judge(reasoning: string, rubric: Rubric): Promise<JudgeResult>;
  generateFeedback(context: FeedbackContext): Promise<string>;
}

// Swappable implementations:
// - GoogleProvider (Gemini) ← demo default
// - AnthropicProvider (Claude)
// - OpenAIProvider (GPT)
// - OllamaProvider (local)
// - MockProvider (for dev/test)
```

### Demo provider: Google Gemini

Phase 0 uses Gemini for these reasons:

- **Best free tier** — 1,500 req/day per model, no credit card required
- **Fast** — Flash models latency is low, good for multi-model voting
- **Quality sufficient** — handles rubric yes/no matching reliably
- **Simple setup** — `@ai-sdk/google` + API key from aistudio.google.com

**Recommended models per task:**

| Task                                    | Model              |
| --------------------------------------- | ------------------ |
| Rubric insight matching (yes/no checks) | `gemini-2.0-flash` |
| Feedback generation (longer, reasoning) | `gemini-2.5-flash` |
| Voting backup (different generation)    | `gemini-1.5-flash` |

### Default during dev: MockProvider

Don't burn quota during routine development. `MockProvider` returns deterministic results based on simple keyword presence — enough to validate flow end-to-end. Switch to `google` only when:

- Testing real scoring quality
- Tuning prompts
- Demoing to others

**Benefits of the abstraction:**

- Switch provider via env variable only
- Mock during dev (save API quota)
- Multi-model voting is just `Promise.all` across providers

---

## 8. Design Direction

**Aesthetic:** Terminal-native dark IDE

- shadcn/ui in dark mode
- Sharp corners (1-2px radius), subtle borders
- Mono font (JetBrains Mono / Fira Code) for code/numbers
- Sans (Inter) for body
- Only 1-2 accent colors

**You decide:** color palette, font pairing, exact spacing

---

## 9. Build Phases (for Claude Code)

### Phase A — Skeleton

```
- Setup pnpm workspace
- Vite + React + TS in apps/web
- Hono + TS in apps/api
- shadcn/ui init + Tailwind v4 config
- Drizzle schema + better-sqlite3 setup
- Empty page components with routing
- AI service interface with MockProvider
```

### Phase B — Core Flow

```
- Problem list page
- Problem detail with Monaco viewer
- 3-solution tabs/grid
- Reasoning input form
- Submit endpoint with mock scoring
```

### Phase C — Real AI Integration

```
- Implement chosen AI provider via Vercel AI SDK
- Write rubric matching prompts
- Decide scoring formula
```

### Phase D — Polish

```
- Result page with breakdown UI
- History view
- Loading/error states
- Keyboard shortcuts
- Dark theme refinement
```

---

## 10. What You Own (Not Claude Code)

- Write the first 5 problem JSON files
- Define the rubric for each problem
- Decide the scoring formula
- Choose the AI provider
- Write prompts for rubric matching
- Color palette and final design polish

---

## 11. Out of Scope (Phase 0)

- ❌ Authentication
- ❌ Public profiles / sharing
- ❌ Battle Mode / Tournament
- ❌ Pro tier
- ❌ Deployment
- ❌ Mobile responsive
- ❌ Tests (write after stable)

---

## 12. First Prompt for Claude Code

```
Setup a pnpm monorepo for a code judgment web app.

Stack:
- apps/web: Vite 6 + React 19 + TypeScript + Tailwind v4 + shadcn/ui
- apps/api: Hono + TypeScript + Drizzle ORM + better-sqlite3
- packages/shared: shared TypeScript types

Setup:
- pnpm workspace
- TypeScript strict mode
- Both apps run in dev mode with concurrently
- Empty page components: Home, Judge, Result, History
- Routing setup with react-router or TanStack Router
- shadcn/ui initialized with dark mode default
- Drizzle schema for an "attempts" table
- Hono server with health check endpoint
- AI service interface with two implementations:
    - MockProvider (default for dev — deterministic, no API calls)
    - GoogleProvider stub using @ai-sdk/google (for demo with Gemini)
- .env.example with AI_PROVIDER and GOOGLE_GENERATIVE_AI_API_KEY

No business logic yet — just a working skeleton I can run with `pnpm dev`.
Default AI_PROVIDER should be "mock" so it works without any keys.
```

---

## 13. Acceptance Criteria

Phase 0 is done when:

1. ✅ `pnpm dev` runs both web + api successfully
2. ✅ Home page shows 5 problems
3. ✅ Judge page displays context, problem, 3 solutions (Monaco)
4. ✅ Submit reasoning → AI score → result page works
5. ✅ History is accessible
6. ✅ Dark theme is consistent throughout

---

## TL;DR

**Stack:** Vite + React + shadcn/ui + Hono + Drizzle + Vercel AI SDK
**Why:** Modern (2026), portable, fast dev, no lock-in
**You own:** Problem content, rubric, scoring formula, AI prompts
**Claude Code builds:** Skeleton, components, infrastructure
