# 🫒 Ollive — LLM Inference Logging & Ingestion System

A full-stack observability platform for LLM applications. Captures inference metadata (latency, tokens, errors) via a lightweight SDK, ingests logs through an event-driven pipeline, and visualizes everything in real-time dashboards.

![Architecture](docs/architecture-diagram.png)

---

## 🚀 Quick Start (Docker Compose)

```bash
# 1. Clone the repo
git clone https://github.com/your-username/ollive.git
cd ollive

# 2. Set up environment
cp .env.example .env
# Edit .env and add at least GEMINI_API_KEY

# 3. Start everything
docker compose up --build

# 4. Open the app
# Frontend: http://localhost:5173
# Backend:  http://localhost:4000
# API Docs: http://localhost:4000/api/health
```

---

## 📐 Architecture Overview

```
┌──────────────┐     SSE Stream     ┌──────────────────────┐
│   React UI   │ ◄────────────────► │   Express Backend    │
│  (Vite)      │                    │                      │
│  - Chat      │                    │  ┌────────────────┐  │
│  - Convos    │    REST API        │  │  Ollive SDK     │  │
│  - Dashboard │ ◄────────────────► │  │  (wraps LLM)   │  │
└──────────────┘                    │  └───────┬────────┘  │
                                    │          │ emit      │
                                    │  ┌───────▼────────┐  │
                                    │  │ Redis Stream    │  │
                                    │  └───────┬────────┘  │
                                    │          │ consume   │
                                    │  ┌───────▼────────┐  │
                                    │  │ Ingestion      │  │
                                    │  │ Worker         │  │
                                    │  └───────┬────────┘  │
                                    │          │ write     │
                                    │  ┌───────▼────────┐  │
                                    │  │ PostgreSQL     │  │
                                    │  └────────────────┘  │
                                    └──────────────────────┘
```

### Data Flow

1. **User sends message** → React frontend via SSE
2. **Ollive SDK wraps the LLM call** → Captures start time, streams tokens, records latency/tokens on completion
3. **SDK emits InferenceLog** → Redis Stream (non-blocking, <1ms)
4. **Ingestion Worker consumes** → Validates with Zod, applies PII redaction, inserts into PostgreSQL
5. **Dashboard queries PostgreSQL** → Aggregates latency, throughput, errors

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + Tailwind CSS + Redux Toolkit |
| Backend | Node.js + Express + TypeScript |
| Validation | Zod DTOs |
| ORM | Prisma |
| Database | PostgreSQL 16 |
| Event Bus | Redis 7 Streams |
| LLM Providers | Gemini, OpenAI, Anthropic |
| Containerization | Docker Compose |

---

## 📁 Project Structure

```
├── backend/
│   └── src/
│       ├── config/          # Env vars, validated with Zod
│       ├── common/          # Shared utils, middleware, DB client
│       ├── sdk/             # Ollive SDK (providers, logger, DTOs)
│       │   ├── providers/   # Gemini, OpenAI, Anthropic adapters
│       │   └── logger/      # Redis Stream logger
│       └── features/        # Feature-based modules
│           ├── chat/        # Chat endpoints + service
│           ├── conversation/# CRUD for conversations
│           ├── ingestion/   # Redis consumer + service
│           └── dashboard/   # Analytics API
├── frontend/
│   └── src/
│       ├── store/           # Redux + RTK Query
│       ├── common/          # Layout, shared components
│       └── features/        # Feature-based modules
│           ├── chat/        # Chat UI + state
│           ├── conversation/# Conversation list
│           └── dashboard/   # Charts + stats
└── docker-compose.yml
```

---

## 🗄️ Database Schema

### Tables

| Table | Purpose |
|-------|---------|
| `conversations` | Chat sessions with status, provider, model |
| `messages` | Individual messages with PII-redacted copies |
| `inference_logs` | Full inference metadata (latency, tokens, errors) |

### Key Design Decisions

- **Separate `inference_logs` from `messages`** — Different query patterns (OLTP vs OLAP)
- **`content_redacted` column** — PII redaction without losing raw data for debugging
- **`rawMetadata` JSONB** — Provider-specific extras without schema bloat
- **UUIDs** — Distributed-friendly, no sequential ID leaking
- **Indexes** on (conversationId, sequenceNumber), (provider, startedAt), (requestStatus, startedAt)

---

## ⚖️ Tradeoffs

| Decision | Why | Tradeoff |
|----------|-----|----------|
| Redis Streams over Kafka | Right-sized for this scale; simpler ops | Less scalable at extreme volume |
| PostgreSQL over ClickHouse | Single DB for chat + analytics; JSONB flexibility | Slower for massive OLAP workloads |
| Regex PII over ML-based (Presidio) | Zero deps, fast, covers 90%+ | Less accurate for edge cases |
| SSE over WebSocket | Matches LLM streaming pattern; simpler | Unidirectional only |
| Prisma over raw SQL | Type safety, migrations, DX | Slight query overhead |
| Constructor DI over framework | Explicit wiring, easy to test | Manual, no auto-discovery |

---

## 🔮 What I'd Improve With More Time

1. **Kubernetes Helm chart** — For production-grade deployment
2. **WebSocket** for real-time dashboard push updates
3. **JWT authentication** with user management
4. **Rate limiting** per provider with circuit breaker pattern
5. **OpenTelemetry** distributed tracing across the pipeline
6. **Batch ingestion** — flush every N events or T seconds for throughput
7. **Comprehensive test suite** — Unit, integration, and E2E tests
8. **Log retention policies** — Auto-archive/purge old inference logs
9. **ML-based PII detection** (Microsoft Presidio) for higher accuracy
10. **Provider response caching** for identical prompts

---

## 🧩 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/chat/message` | Send message, get SSE stream |
| GET | `/api/conversations` | List conversations (filterable) |
| GET | `/api/conversations/:id` | Get conversation with messages |
| PATCH | `/api/conversations/:id` | Update conversation |
| POST | `/api/conversations/:id/cancel` | Cancel a conversation |
| POST | `/api/conversations/:id/resume` | Resume a conversation |
| DELETE | `/api/conversations/:id` | Delete a conversation |
| POST | `/api/ingest/logs` | Fallback REST ingestion |
| GET | `/api/dashboard/stats` | Overall stats |
| GET | `/api/dashboard/latency` | Latency timeseries |
| GET | `/api/dashboard/throughput` | Throughput timeseries |
| GET | `/api/dashboard/errors` | Error breakdown |
| GET | `/api/config/providers` | Available providers |
| GET | `/api/health` | Health check |

---

## 🔐 Multi-Provider Support

All three providers (Gemini, OpenAI, Anthropic) are implemented. The system uses a **toggle pattern**:

- Set API keys in `.env` → Provider becomes available in the UI
- No key → Provider is greyed out with "No API key" tooltip
- Code always exists for all providers — it's a runtime check

```env
GEMINI_API_KEY=your-key      # ✅ Available
# OPENAI_API_KEY=             # ❌ Greyed out
# ANTHROPIC_API_KEY=          # ❌ Greyed out
```

---

## 📄 License

MIT
