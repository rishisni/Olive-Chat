import { Request, Response, NextFunction } from 'express';
import { DashboardService } from './dashboard.service';

export class DashboardController {
  constructor(private dashboardService: DashboardService) {}

  getStats = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const stats = await this.dashboardService.getStats();
      res.json({ success: true, data: stats });
    } catch (error) {
      next(error);
    }
  };

  getLatency = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const provider = req.query.provider as string | undefined;
      const hours = parseInt(req.query.hours as string) || 24;
      const data = await this.dashboardService.getLatencyTimeseries(provider, hours);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  };

  getThroughput = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const provider = req.query.provider as string | undefined;
      const hours = parseInt(req.query.hours as string) || 24;
      const data = await this.dashboardService.getThroughputTimeseries(provider, hours);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  };

  getErrors = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const hours = parseInt(req.query.hours as string) || 24;
      const data = await this.dashboardService.getErrorBreakdown(hours);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  };
}
