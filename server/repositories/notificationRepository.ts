import db, { Notification } from '../db';
import { userRepository } from './userRepository';

export interface PopulatedNotification extends Notification {
  sender: {
    id: number;
    username: string;
    avatar_url: string;
  } | null;
}

export class NotificationRepository {
  async create(user_id: number, type: 'like' | 'comment' | 'follow' | 'mention', sender_id: number, post_id: number | null): Promise<number> {
    const [result] = await db.query(
      'INSERT INTO notifications (user_id, type, sender_id, post_id) VALUES (?, ?, ?, ?)',
      [user_id, type, sender_id, post_id]
    );
    return result.insertId;
  }

  async getByUserId(userId: number): Promise<PopulatedNotification[]> {
    const [rows] = await db.query('SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC', [userId]);
    const populated = [];
    for (const r of rows) {
      const sender = await userRepository.findById(r.sender_id);
      populated.push({
        ...r,
        sender: sender ? { id: sender.id, username: sender.username, avatar_url: sender.avatar_url } : null
      });
    }
    return populated;
  }

  async markAllAsRead(userId: number): Promise<boolean> {
    await db.query('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [userId]);
    return true;
  }

  async getUnreadCount(userId: number): Promise<number> {
    const [rows] = await db.query('SELECT * FROM notifications WHERE user_id = ? AND is_read = 0', [userId]);
    return rows.length;
  }
}

export const notificationRepository = new NotificationRepository();
