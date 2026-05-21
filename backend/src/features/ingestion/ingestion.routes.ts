import { Router, Request, Response, NextFunction } from 'express';
import { IngestionService } from './ingestion.service';

/**
 * Fallback REST ingestion endpoint
 * Used when Redis is unavailable — SDK can POST directly here
 */
export function createIngestionRoutes(ingestionService: IngestionService): Router {
  const router = Router();

  router.post('/logs', async (req: Request, res: Response, next: NextFunction) => {
    try {
      await ingestionService.processLog(req.body);
      res.json({ success: true, message: 'Log ingested' });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
