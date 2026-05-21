import { Router } from 'express';
import { DashboardController } from './dashboard.controller';

export function createDashboardRoutes(controller: DashboardController): Router {
  const router = Router();

  router.get('/stats', controller.getStats);
  router.get('/latency', controller.getLatency);
  router.get('/throughput', controller.getThroughput);
  router.get('/errors', controller.getErrors);

  return router;
}
