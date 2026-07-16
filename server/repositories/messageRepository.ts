import db, { Message, User } from '../db';
import { userRepository } from './userRepository';

export interface ChatSession {
  other_user: {
    id: number;
    username: string;
    avatar_url: string;
    bio: string | null;
  };
  last_message: Message;
  unread_count: number;
}

export class MessageRepository {
  async saveMessage(senderId: number, receiverId: number, content: string): Promise<Message> {
    const [result] = await db.query(
      'INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?)',
      [senderId, receiverId, content]
    );
    const messages = db.get('messages');
    const msg = messages.find(m => m.id === result.insertId)!;
    return msg;
  }

  async getChatHistory(user1: number, user2: number): Promise<Message[]> {
    const [rows] = await db.query(
      'SELECT * FROM messages WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?) ORDER BY id ASC',
      [user1, user2, user2, user1]
    );
    return rows;
  }

  async markAsRead(receiverId: number, senderId: number): Promise<boolean> {
    await db.query(
      'UPDATE messages SET is_read = 1 WHERE receiver_id = ? AND sender_id = ?',
      [receiverId, senderId]
    );
    return true;
  }

  async getRecentChats(userId: number): Promise<ChatSession[]> {
    const messages = db.get('messages').filter(m => m.sender_id === userId || m.receiver_id === userId);
    
    // Agrupar mensagens por outro usuário
    const sessionsMap = new Map<number, Message[]>();
    for (const msg of messages) {
      const otherId = msg.sender_id === userId ? msg.receiver_id : msg.sender_id;
      if (!sessionsMap.has(otherId)) {
        sessionsMap.set(otherId, []);
      }
      sessionsMap.get(otherId)!.push(msg);
    }

    const sessions: ChatSession[] = [];
    for (const [otherId, msgs] of sessionsMap.entries()) {
      const otherUser = await userRepository.findById(otherId);
      if (!otherUser) continue;

      // Pegar a mais recente
      const sorted = [...msgs].sort((a, b) => b.id - a.id);
      const lastMsg = sorted[0];

      // Contar não lidas recebidas por mim
      const unread = msgs.filter(m => m.receiver_id === userId && m.is_read === 0).length;

      sessions.push({
        other_user: {
          id: otherUser.id,
          username: otherUser.username,
          avatar_url: otherUser.avatar_url,
          bio: otherUser.bio
        },
        last_message: lastMsg,
        unread_count: unread
      });
    }

    // Ordenar sessões pela mensagem mais recente descrescente
    return sessions.sort((a, b) => b.last_message.id - a.last_message.id);
  }
}

export const messageRepository = new MessageRepository();
