# Ollive — LLM Inference Logging & Ingestion

Full-stack observability for LLM chat apps: a React chat UI, an Express backend, an in-process **Ollive SDK** that wraps provider calls, Redis Streams ingestion, and PostgreSQL storage with dashboards.

---

## Quick start (Docker Compose)

```bash
git clone <your-repo-url>
cd Olive
cp .env.example .env
# Add at least one key, e.g. OPENAI_API_KEY=sk-...

docker compose up --build
```

| Service    | URL |
|-----------|-----|
| Frontend  | http://localhost:5173 |
| Backend   | http://localhost:4000 |
| Health    | http://localhost:4000/api/health |

Docker sets `DATABASE_URL=postgresql://ollive:ollive_secret@postgres:5432/ollive_db` and `REDIS_URL=redis://redis:6379` for the backend container.

### Local dev (without Docker)

```bash
# Terminal 1 — Postgres + Redis (or use Docker for only those services)
# Terminal 2
cd backend && npm install && npm run prisma:deploy && npm run dev

# Terminal 3
cd frontend && npm install && npm run dev
```

Root `.env.example` documents all variables. Frontend uses `VITE_API_URL=http://localhost:4000/api`.

---

## What is implemented

### 1. Chatbot (`frontend/src/features/chat`, `backend/src/features/chat`)

- **Providers**: Gemini, OpenAI, Anthropic (`backend/src/sdk/providers/`). Enabled when the matching API key exists in `.env`.
- **Models**: Listed in `GET /api/config/providers` (e.g. `gpt-4.1-nano`, `gemini-2.0-flash`, `claude-sonnet-4-20250514`).
- **Multi-turn**: Last 20 non-empty messages per conversation (`CONTEXT_WINDOW_SIZE` in `chat.service.ts`).
- **Streaming**: SSE from `POST /api/chat/message`; UI shows live tokens and tok/s.
- **Stop**: AbortController on the client; server marks the assistant row `is_cancelled` and SDK logs `requestStatus: cancelled`.

### 2. Ollive SDK (`backend/src/sdk/`)

`OlliveClient.chatStream()` wraps every provider stream and emits an `InferenceLogPayload` when the stream ends (success, error, or cancel):

| Field | Source |
|-------|--------|
| `provider`, `model` | Request + provider default |
| `conversationId`, `messageId` | Chat service (placeholder message created before stream) |
| `latencyMs`, `timeToFirstTokenMs`, `tokensPerSecond` | Measured in wrapper |
| `promptTokens`, `completionTokens`, `totalTokens` | Provider usage when available |
| `requestStatus` | `success` \| `error` \| `cancelled` |
| `requestPreview`, `responsePreview` | First 200 chars of last user message / completion |
| `startedAt`, `completedAt` | ISO timestamps |

Logs are sent with `RedisLogger.emit()` → Redis Stream `ollive:inference_logs` (non-blocking). Fallback: `POST /api/ingest/logs`.

### 3. Ingestion (`backend/src/features/ingestion/`)

- **Worker**: `IngestionWorker` uses consumer group `ollive-ingestion` on `ollive:inference_logs`.
- **Service**: Zod validation (`InferenceLogDTO`), PII redaction on previews, upsert into `inference_logs`.
- **Linking**: `messageId` is attached when the assistant placeholder row exists (created before streaming starts).

### 4. Database (Prisma — `backend/prisma/schema.prisma`)

| Table | Purpose |
|-------|---------|
| `conversations` | Session: `status` (`active` \| `cancelled` \| `completed`), `provider`, `model` |
| `messages` | `content` (raw for chat) + `content_redacted` (PII-stripped) |
| `inference_logs` | Observability row per assistant inference |

**Status flow**

- New chat → `active`
- Successful reply → `completed` (next user message sets back to `active`)
- History **Cancel** → `cancelled` (blocks chat until **Resume**)
- Stream **Stop** → message `is_cancelled`; conversation stays `active`

### 5. Frontend features

| Route | Feature |
|-------|---------|
| `/chat` | Chat, model selector, New Chat, Stop streaming |
| `/conversations` | List/filter, inspect messages, **PII Redacted** tab, cancel/resume/open in chat |
| `/dashboard` | Stats, latency, throughput, errors charts |

---

## API reference

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/chat/message` | SSE stream; body: `{ message, provider, model?, conversationId? }` |
| GET | `/api/conversations` | List; query: `status`, `page`, `limit` |
| GET | `/api/conversations/:id` | Detail with `contentRedacted` + inference previews |
| POST | `/api/conversations/:id/cancel` | Set status `cancelled` |
| POST | `/api/conversations/:id/resume` | Set status `active` |
| DELETE | `/api/conversations/:id` | Delete conversation |
| POST | `/api/ingest/logs` | Direct ingestion (Redis fallback) |
| GET | `/api/dashboard/stats` | Aggregate counts |
| GET | `/api/dashboard/latency` | Latency series; query: `hours`, `provider?` |
| GET | `/api/dashboard/throughput` | Token throughput series |
| GET | `/api/dashboard/errors` | Errors by provider/status |
| GET | `/api/config/providers` | Available providers + model lists |
| GET | `/api/health` | `{ status: "ok" }` |

---

## PII redaction

Implemented in `backend/src/common/utils/pii-redactor.ts`:

- **When**: On every message save (`content_redacted`) and on inference `requestPreview` / `responsePreview` at ingestion.
- **Patterns**: Email, US phones (including `+1-555-0199`), international `+…`, SSN, credit card, IPv4.
- **UI**: History → **PII Redacted** tab shows `contentRedacted` and previews; **Messages** shows raw content for chat debugging.

Run tests: `cd backend && npm test`

---

## Architecture (runtime)

```
Browser (React)
  │  SSE POST /api/chat/message
  ▼
Express ChatController → ChatService → OlliveClient.chatStream()
  │                                      │
  │                                      ├─► Gemini / OpenAI / Anthropic APIs
  │                                      └─► RedisLogger → XADD ollive:inference_logs
  ▼
PostgreSQL (messages, conversations)          IngestionWorker → IngestionService → inference_logs
```

See [docs/architecture.md](docs/architecture.md) for ingestion flow, logging strategy, scaling, and failure handling.

**Visual architecture (HTML):** open [docs/architecture.html](docs/architecture.html) in a browser for the full end-to-end flow, tech stack, schema, and API reference.

---

## Schema tradeoffs

| Decision | Rationale |
|----------|-----------|
| Separate `messages` and `inference_logs` | Chat OLTP vs analytics queries; different indexes |
| Raw + `content_redacted` | Model needs full text; logs/dashboards use redacted copies |
| Redis Streams vs Kafka | Simpler ops for take-home scale; consumer groups still give durability |
| SSE vs WebSocket | One-way token stream matches LLM APIs; less complexity |
| Regex PII vs Presidio | No extra service; fast; documented edge cases |
| Placeholder assistant row before stream | Ensures `messageId` exists when ingestion runs |

---

## What we would improve with more time

1. Kubernetes Helm chart and health probes  
2. JWT auth and per-tenant API keys  
3. ML PII (Presidio) and show redacted-by-default in production UI  
4. OpenTelemetry traces across SDK → Redis → worker  
5. Automated integration/E2E tests in CI  
6. WebSocket dashboard live updates  
7. Circuit breakers per provider  

---

## Bonus checklist (assignment)

| Item | Status |
|------|--------|
| Multi-provider (Gemini, OpenAI, Anthropic) | Done |
| Streaming SSE | Done |
| Latency / throughput / errors dashboards | Done |
| Docker Compose one command | Done |
| Event architecture (Redis Streams) | Done |
| PII redaction | Done (regex; see tests) |
| Self-hosted Kubernetes | Not implemented |
| Cancel / list / resume conversations | Done |

---

## License

MIT
