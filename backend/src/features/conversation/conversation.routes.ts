import { Router } from 'express';
import { ConversationController } from './conversation.controller';

export function createConversationRoutes(controller: ConversationController): Router {
  const router = Router();

  router.get('/', controller.list);
  router.get('/:id', controller.getById);
  router.patch('/:id', controller.update);
  router.post('/:id/cancel', controller.cancel);
  router.post('/:id/resume', controller.resume);
  router.delete('/:id', controller.delete);

  return router;
}
