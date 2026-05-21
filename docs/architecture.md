# Architecture Notes — Ollive

## Ingestion Flow

```
SDK (in-process) → Redis Stream → Ingestion Worker → PostgreSQL
```

1. **SDK wraps every LLM call** — The `OlliveClient` is a transparent wrapper. When a chat stream completes (or errors), it constructs an `InferenceLogPayload` with all captured metadata.

2. **Redis Stream emit (non-blocking)** — The SDK calls `XADD` to push the log event into the `ollive:inference_logs` stream. This takes <1ms and never blocks the response to the user. If Redis is down, the error is logged but chat continues unaffected.

3. **Consumer Group processing** — The `IngestionWorker` uses Redis consumer groups (`XREADGROUP`) for reliable processing. Messages are only removed from the stream after explicit `XACK`. If the worker crashes, unacknowledged messages are automatically retried on restart.

4. **Validation + PII Redaction** — Each consumed event is validated against the Zod `InferenceLogDTO` schema. Request/response previews are run through the regex-based PII redactor before storage.

5. **Idempotent PostgreSQL upsert** — Uses `upsert` with the log's UUID to prevent duplicate writes on retry.

## Logging Strategy

We log **every inference call** regardless of outcome:

| Status | What's logged |
|--------|---------------|
| `success` | Full metadata: latency, tokens, TTFT, tokens/sec, previews |
| `error` | Error message, partial metadata (latency up to failure point) |
| `cancelled` | Partial content, cancellation metadata |

**Two-tier storage:**
- `messages` table: Raw content + PII-redacted copy → for chat functionality
- `inference_logs` table: Observability data → for dashboards and analysis

This separation means chat queries are fast (simple table), and analytics queries can be optimized independently (different indexes, potential future partitioning).

## Scaling Considerations

### Current Design (Single Instance)
- Backend runs chat API + ingestion worker in the same process
- PostgreSQL handles both OLTP (chat) and OLAP (dashboards)
- Redis Streams provides async decoupling

### Scaling Path

1. **Horizontal backend scaling**: Backend is stateless. Run N replicas behind a load balancer. Each connects to the same Redis + PostgreSQL.

2. **Ingestion worker scaling**: Redis consumer groups automatically distribute messages across multiple consumers. Add more workers by starting additional instances with unique `CONSUMER_NAME`.

3. **Database scaling**:
   - Read replicas for dashboard queries
   - Partition `inference_logs` by `started_at` for time-range queries
   - Eventually move analytics to ClickHouse or TimescaleDB

4. **Event bus scaling**: Redis Streams → Kafka migration is clean since the producer/consumer interface is similar. Kafka adds partitioning, compaction, and multi-datacenter replication.

5. **Provider scaling**: Add circuit breakers with exponential backoff per provider. Implement request queuing to respect rate limits.

## Failure Handling

| Failure Scenario | Behavior |
|-----------------|----------|
| **LLM provider down** | SDK catches exception, logs `status: 'error'`, returns error to user. Other providers still work. |
| **Redis down** | SDK's `emit()` catches the error silently. Chat continues normally. Logs are lost (acceptable tradeoff). Fallback: POST to `/api/ingest/logs` REST endpoint. |
| **Ingestion worker crash** | Unacknowledged messages stay in Redis Stream. Auto-retried when worker restarts. No data loss. |
| **PostgreSQL write failure** | Ingestion worker logs the error, does NOT acknowledge the Redis message. Message retried on next loop iteration. |
| **Frontend loses SSE connection** | Browser detects disconnect. User can resume conversation from the conversations list — all messages are persisted in DB. |
| **Malformed log payload** | Zod validation rejects it. Message is acknowledged (to prevent infinite retry) but logged as a warning. |

## Event-Based Architecture

The system follows a **producer-consumer event pattern**:

```
Producer (SDK) → Event Bus (Redis Streams) → Consumer (Ingestion Worker) → Store (PostgreSQL)
```

Benefits:
- **Decoupled**: SDK and ingestion evolve independently
- **Non-blocking**: Chat response isn't delayed by log writing
- **Durable**: Redis Streams persist messages until acknowledged
- **Scalable**: Consumer groups enable parallel processing
- **Resilient**: Failed messages auto-retry on worker restart

## PII Redaction

Applied at two points:
1. **Message storage** — `content_redacted` column on every message
2. **Inference log previews** — `requestPreview` and `responsePreview` fields

Patterns detected: emails, US/international phone numbers, SSNs, credit card numbers, IPv4 addresses.

Regex-based approach chosen for:
- Zero additional dependencies
- Sub-millisecond processing time
- 90%+ coverage of common PII patterns
- Easy to extend with new patterns
