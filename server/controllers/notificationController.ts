import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import { notificationRepository } from '../repositories/notificationRepository';

export class NotificationController {
  async getNotifications(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const notifications = await notificationRepository.getByUserId(userId);
      res.json({ notifications });
    } catch (err) {
      next(err);
    }
  }

  async markAllAsRead(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      await notificationRepository.markAllAsRead(userId);
      res.json({ success: true, message: 'Todas as notificações marcadas como lidas.' });
    } catch (err) {
      next(err);
    }
  }

  async getUnreadCount(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const count = await notificationRepository.getUnreadCount(userId);
      res.json({ count });
    } catch (err) {
      next(err);
    }
  }
}

export const notificationController = new NotificationController();
