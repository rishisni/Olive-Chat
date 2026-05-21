import { Router } from 'express';
import { ChatController } from './chat.controller';

export function createChatRoutes(controller: ChatController): Router {
  const router = Router();

  router.post('/message', controller.sendMessage);

  return router;
}
