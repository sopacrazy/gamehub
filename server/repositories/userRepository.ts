import db, { User } from '../db';

export class UserRepository {
  async findByEmail(email: string): Promise<User | null> {
    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    return rows.length > 0 ? rows[0] : null;
  }

  async findByUsername(username: string): Promise<User | null> {
    const [rows] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
    return rows.length > 0 ? rows[0] : null;
  }

  async findById(id: number): Promise<User | null> {
    const [rows] = await db.query('SELECT * FROM users WHERE id = ?', [id]);
    return rows.length > 0 ? rows[0] : null;
  }

  async create(userData: Omit<User, 'id' | 'created_at' | 'updated_at' | 'refresh_token'>): Promise<number> {
    const [result] = await db.query(
      'INSERT INTO users (username, email, password_hash, avatar_url, banner_url, bio, favorite_games, platforms, game_tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        userData.username,
        userData.email,
        userData.password_hash,
        userData.avatar_url,
        userData.banner_url,
        userData.bio,
        JSON.stringify(userData.favorite_games || []),
        JSON.stringify(userData.platforms || []),
        JSON.stringify(userData.game_tags || [])
      ]
    );
    return result.insertId;
  }

  async update(id: number, fields: Partial<User>): Promise<boolean> {
    // Buscar primeiro para mesclar as alterações
    const user = await this.findById(id);
    if (!user) return false;

    const updatedUser = { ...user, ...fields };
    
    // Se o refresh_token estiver sendo atualizado
    if ('refresh_token' in fields) {
      await db.query('UPDATE users SET refresh_token = ? WHERE id = ?', [fields.refresh_token, id]);
      return true;
    }

    // Atualização completa do perfil gamer e avatar
    await db.query(
      'UPDATE users SET avatar_url = ?, banner_url = ?, bio = ?, favorite_games = ?, platforms = ?, game_tags = ? WHERE id = ?',
      [
        updatedUser.avatar_url,
        updatedUser.banner_url,
        updatedUser.bio,
        JSON.stringify(updatedUser.favorite_games),
        JSON.stringify(updatedUser.platforms),
        JSON.stringify(updatedUser.game_tags),
        id
      ]
    );
    return true;
  }

  async search(searchTerm: string): Promise<User[]> {
    const [rows] = await db.query(
      'SELECT id, username, email, avatar_url, bio, favorite_games, platforms, game_tags FROM users WHERE username LIKE ? OR bio LIKE ?',
      [`%${searchTerm}%`, `%${searchTerm}%`]
    );
    return rows;
  }

  async follow(followerId: number, followingId: number): Promise<boolean> {
    await db.query('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)', [followerId, followingId]);
    return true;
  }

  async unfollow(followerId: number, followingId: number): Promise<boolean> {
    await db.query('DELETE FROM follows WHERE follower_id = ? AND following_id = ?', [followerId, followingId]);
    return true;
  }

  async isFollowing(followerId: number, followingId: number): Promise<boolean> {
    const [rows] = await db.query('SELECT * FROM follows WHERE follower_id = ? AND following_id = ?', [followerId, followingId]);
    return rows.length > 0;
  }

  async getFollowers(userId: number): Promise<User[]> {
    const [follows] = await db.query('SELECT follower_id FROM follows WHERE following_id = ?', [userId]);
    if (follows.length === 0) return [];
    
    const followers: User[] = [];
    for (const f of follows) {
      const u = await this.findById(f.follower_id);
      if (u) followers.push(u);
    }
    return followers;
  }

  async getFollowing(userId: number): Promise<User[]> {
    const [follows] = await db.query('SELECT following_id FROM follows WHERE follower_id = ?', [userId]);
    if (follows.length === 0) return [];
    
    const following: User[] = [];
    for (const f of follows) {
      const u = await this.findById(f.following_id);
      if (u) following.push(u);
    }
    return following;
  }
}

export const userRepository = new UserRepository();
