import { Request, Response, NextFunction } from 'express';
import { ConversationService } from './conversation.service';
import { ListConversationsDTO, UpdateConversationDTO } from './conversation.dto';

export class ConversationController {
  constructor(private conversationService: ConversationService) {}

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = ListConversationsDTO.parse(req.query);
      const result = await this.conversationService.list(input);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = req.params.id as string;
      const result = await this.conversationService.getById(id);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = req.params.id as string;
      const input = UpdateConversationDTO.parse(req.body);
      const result = await this.conversationService.update(id, input);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  };

  cancel = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = req.params.id as string;
      const result = await this.conversationService.cancel(id);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  };

  resume = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = req.params.id as string;
      const result = await this.conversationService.resume(id);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  };

  delete = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = req.params.id as string;
      const result = await this.conversationService.delete(id);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  };
}
