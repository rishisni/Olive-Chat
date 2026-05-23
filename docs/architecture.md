# Architecture Notes — Ollive

This document describes the **running system** in this repository. File paths refer to `backend/src/` unless noted.

---

## Ingestion flow

```
OlliveClient (SDK)  →  Redis Stream "ollive:inference_logs"  →  IngestionWorker  →  IngestionService  →  PostgreSQL
```

1. **Producer** — `sdk/ollive-client.ts` wraps `provider.streamChat()`. In a `finally` block it builds `InferenceLogPayload` and calls `sdk/logger/redis-logger.ts` (`XADD`, non-awaited).

2. **Transport** — Stream key: `ollive:inference_logs`. Consumer group: `ollive-ingestion` (created on worker start in `features/ingestion/ingestion.worker.ts`).

3. **Consumer** — `IngestionWorker` reads with `XREADGROUP`, validates via `InferenceLogDTO` (Zod in `sdk/dto/inference-log.dto.ts`), calls `IngestionService.processLog()`.

4. **Persistence** — Upsert on `inference_logs.id`. `requestPreview` and `responsePreview` are passed through `PIIRedactor` before insert. `messageId` is kept only if a row exists in `messages` (placeholder created in `ChatService.sendMessage` before streaming).

5. **Fallback** — `POST /api/ingest/logs` (`features/ingestion/ingestion.routes.ts`) calls the same `processLog()` if Redis publish fails.

---

## Logging strategy

Every assistant inference produces one log row:

| `requestStatus` | When |
|-----------------|------|
| `success` | Stream finished normally |
| `cancelled` | User clicked Stop or client disconnected (`abort()`) |
| `error` | Provider threw (e.g. invalid API key) |

**Two storage layers**

| Store | Contents |
|-------|----------|
| `messages` | Full `content` for chat + `content_redacted` for compliance views |
| `inference_logs` | Latency, tokens, status, redacted previews, `rawMetadata` JSON |

User messages do not get an `inference_logs` row; only assistant generations do.

---

## Chat request path

1. `POST /api/chat/message` → `ChatController.sendMessage`
2. `ChatService.sendMessage`: create/find conversation, save user message, load last 20 messages, **create empty assistant placeholder**, call `OlliveClient.chatStream`
3. Controller streams SSE tokens; on end calls `saveAssistantMessage` (update placeholder, set conversation `completed` unless cancelled)
4. SDK `finally` emits Redis event (parallel to DB update)

---

## Frontend conversation lifecycle

| Action | API | Effect |
|--------|-----|--------|
| Stop (chat) | Abort fetch | Partial assistant text; log `cancelled`; conversation stays `active` |
| Cancel (history) | `POST .../cancel` | `conversations.status = cancelled` |
| Resume (history) | `POST .../resume` then load into Redux | `status = active`; navigate to `/chat` |
| Open (active/completed) | Load messages only | Continue chatting; completed → `active` on next send |

---

## Scaling considerations

**Current**: Single Node process runs HTTP API + ingestion worker. Stateless API can be replicated behind a load balancer; all instances share Postgres and Redis.

**Ingestion**: Add workers with different `CONSUMER_NAME` values; Redis consumer groups balance partitions.

**Database**: Read replicas for dashboard queries; time-partition `inference_logs` by `started_at` at high volume.

**Event bus**: Replace Redis Streams with Kafka using the same payload shape if cross-region or very high throughput is required.

---

## Failure handling

| Scenario | Behavior |
|----------|----------|
| Invalid/missing provider API key | Provider throws; SSE `error` event; SDK logs `requestStatus: error` with `errorMessage` |
| Redis unavailable | `RedisLogger.emit` logs warning; chat continues; logs lost unless client uses REST ingest |
| Worker crash | Unacked Redis messages reprocessed after restart |
| Postgres write failure | Worker does not ACK; message retried |
| Malformed ingest payload | Zod reject; logged; ACK to avoid poison-loop (see worker) |
| Cancelled conversation | `ChatService` rejects new messages until resume |

---

## PII redaction

- **Code**: `common/utils/pii-redactor.ts`
- **Tests**: `common/utils/pii-redactor.test.ts` (includes assignment starter prompt with `+1-555-0199`)
- **UI**: History inspector → **PII Redacted** tab reads `contentRedacted`, `requestPreview`, `responsePreview` from `GET /api/conversations/:id`

Raw content in API JSON is intentional for operator debugging; redacted fields are the compliance-facing view.

---

## Event-based architecture

Producer (SDK) and consumer (worker) are decoupled:

- Chat latency is not blocked by Postgres writes for logs
- Worker can be scaled or restarted independently
- Stream retention + consumer groups provide at-least-once delivery

---

## Not in this repo

- Kubernetes / Helm manifests
- Authentication
- DeepSeek / Grok providers (extensible via `ProviderFactory`)
