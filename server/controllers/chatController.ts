import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import { messageRepository } from '../repositories/messageRepository';

export class ChatController {
  async getRecentChats(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const chats = await messageRepository.getRecentChats(userId);
      res.json({ chats });
    } catch (err) {
      next(err);
    }
  }

  async getChatHistory(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const otherUserId = Number(req.params.otherUserId);

      const messages = await messageRepository.getChatHistory(userId, otherUserId);
      res.json({ messages });
    } catch (err) {
      next(err);
    }
  }

  async markAsRead(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const otherUserId = Number(req.params.otherUserId);

      await messageRepository.markAsRead(userId, otherUserId);
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  }
}

export const chatController = new ChatController();
