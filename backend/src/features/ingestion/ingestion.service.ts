import { PrismaClient } from '@prisma/client';
import { InferenceLogDTO, InferenceLogPayload } from '../../sdk/dto/inference-log.dto';
import { PIIRedactor } from '../../common/utils/pii-redactor';

/**
 * Ingestion Service — validates, redacts PII, and stores inference logs
 */
export class IngestionService {
  constructor(
    private prisma: PrismaClient,
    private piiRedactor: PIIRedactor
  ) {}

  /**
   * Process a raw inference log event
   */
  async processLog(rawPayload: unknown): Promise<void> {
    // 1. Validate
    const payload = InferenceLogDTO.parse(rawPayload);

    // 2. PII redaction on previews
    const redactedLog = this.redactPayload(payload);

    // 3. Store in database
    // Retry briefly if assistant message row is not yet visible (race with stream save)
    let messageId: string | undefined = redactedLog.messageId || undefined;
    if (messageId) {
      for (let attempt = 0; attempt < 5; attempt++) {
        const msgExists = await this.prisma.message.findUnique({
          where: { id: messageId },
        });
        if (msgExists) break;
        if (attempt === 4) messageId = undefined;
        else await new Promise((r) => setTimeout(r, 200));
      }
    }

    await this.prisma.inferenceLog.upsert({
      where: { id: redactedLog.id },
      create: {
        id: redactedLog.id,
        conversationId: redactedLog.conversationId,
        messageId,
        provider: redactedLog.provider,
        model: redactedLog.model,
        requestStatus: redactedLog.requestStatus,
        errorMessage: redactedLog.errorMessage || null,
        promptTokens: redactedLog.promptTokens || null,
        completionTokens: redactedLog.completionTokens || null,
        totalTokens: redactedLog.totalTokens || null,
        latencyMs: redactedLog.latencyMs || null,
        timeToFirstTokenMs: redactedLog.timeToFirstTokenMs || null,
        tokensPerSecond: redactedLog.tokensPerSecond || null,
        requestPreview: redactedLog.requestPreview || null,
        responsePreview: redactedLog.responsePreview || null,
        rawMetadata: (redactedLog.rawMetadata as any) || undefined,
        startedAt: new Date(redactedLog.startedAt),
        completedAt: redactedLog.completedAt ? new Date(redactedLog.completedAt) : null,
      },
      update: {}, // No-op if already exists (idempotent)
    });

    console.log(`✅ Ingested log ${redactedLog.id} [${redactedLog.provider}/${redactedLog.model}] ${redactedLog.requestStatus} ${redactedLog.latencyMs?.toFixed(0)}ms`);
  }

  /**
   * PII-redact the preview fields
   */
  private redactPayload(payload: InferenceLogPayload): InferenceLogPayload {
    return {
      ...payload,
      requestPreview: payload.requestPreview
        ? this.piiRedactor.redactedPreview(payload.requestPreview)
        : undefined,
      responsePreview: payload.responsePreview
        ? this.piiRedactor.redactedPreview(payload.responsePreview)
        : undefined,
    };
  }
}
