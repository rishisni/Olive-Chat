import express from 'express';
import cors from 'cors';
import { config, availableProviders, allProviders } from './config';
import prisma from './common/db/prisma';
import { getRedisClient, connectRedis } from './common/utils/redis';
import { errorHandler } from './common/middleware/error-handler';
import { requestLogger } from './common/middleware/request-logger';
import { PIIRedactor } from './common/utils/pii-redactor';

// SDK
import { OlliveClient, ProviderFactory } from './sdk';

// Features
import { ChatService } from './features/chat/chat.service';
import { ChatController } from './features/chat/chat.controller';
import { createChatRoutes } from './features/chat/chat.routes';

import { ConversationService } from './features/conversation/conversation.service';
import { ConversationController } from './features/conversation/conversation.controller';
import { createConversationRoutes } from './features/conversation/conversation.routes';

import { IngestionService } from './features/ingestion/ingestion.service';
import { IngestionWorker } from './features/ingestion/ingestion.worker';
import { createIngestionRoutes } from './features/ingestion/ingestion.routes';

import { DashboardService } from './features/dashboard/dashboard.service';
import { DashboardController } from './features/dashboard/dashboard.controller';
import { createDashboardRoutes } from './features/dashboard/dashboard.routes';

async function bootstrap() {
  const app = express();

  // --- Middleware ---
  app.use(cors({ origin: config.corsOrigin, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(requestLogger);

  // --- Dependencies (Constructor-based DI) ---
  const redis = getRedisClient();
  await connectRedis();
  console.log('✅ Redis connected');

  // Test database connection
  await prisma.$connect();
  console.log('✅ PostgreSQL connected');

  const piiRedactor = new PIIRedactor();
  const providerFactory = new ProviderFactory();
  const olliveSdk = new OlliveClient({ redis, providerFactory });

  // --- Feature Services ---
  const chatService = new ChatService(prisma, olliveSdk, piiRedactor);
  const conversationService = new ConversationService(prisma);
  const ingestionService = new IngestionService(prisma, piiRedactor);
  const dashboardService = new DashboardService(prisma);

  // --- Feature Controllers ---
  const chatController = new ChatController(chatService);
  const conversationController = new ConversationController(conversationService);
  const dashboardController = new DashboardController(dashboardService);

  // --- Routes ---
  app.use('/api/chat', createChatRoutes(chatController));
  app.use('/api/conversations', createConversationRoutes(conversationController));
  app.use('/api/ingest', createIngestionRoutes(ingestionService));
  app.use('/api/dashboard', createDashboardRoutes(dashboardController));

  // Provider config endpoint
  app.get('/api/config/providers', (_req, res) => {
    res.json({
      success: true,
      data: {
        available: availableProviders,
        all: allProviders,
        models: {
          gemini: ['gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-1.5-pro'],
          openai: ['gpt-4.1-nano', 'gpt-4.1-mini', 'gpt-4.1', 'gpt-4o', 'gpt-4o-mini'],
          anthropic: ['claude-sonnet-4-20250514', 'claude-haiku-4-20250514'],
        },
      },
    });
  });

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // --- Error Handler (must be last) ---
  app.use(errorHandler);

  // --- Start Ingestion Worker (background) ---
  const ingestionWorker = new IngestionWorker(redis, ingestionService);
  // Run in background — don't await
  ingestionWorker.start().catch((err) => {
    console.error('❌ Ingestion worker crashed:', err);
  });

  // --- Start Server ---
  app.listen(config.port, () => {
    console.log(`
╔══════════════════════════════════════════════╗
║          🫒 Ollive Backend                   ║
║──────────────────────────────────────────────║
║  Server:    http://localhost:${config.port}          ║
║  Providers: ${availableProviders.length > 0 ? availableProviders.join(', ') : 'NONE (add API keys)'}
║  Env:       ${config.nodeEnv}                       ║
╚══════════════════════════════════════════════╝
    `);
  });

  // --- Graceful Shutdown ---
  const shutdown = async () => {
    console.log('\n🛑 Shutting down...');
    ingestionWorker.stop();
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('❌ Failed to start:', err);
  process.exit(1);
});
