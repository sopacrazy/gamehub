import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

const DB_PATH = path.join(process.cwd(), 'server', 'data', 'database.json');

// Interface para o banco de dados
export interface User {
  id: number;
  username: string;
  email: string;
  password_hash: string;
  avatar_url: string;
  banner_url: string;
  bio: string | null;
  favorite_games: string[];
  platforms: string[];
  game_tags: string[];
  refresh_token: string | null;
  created_at: string;
  updated_at: string;
}

export interface Follow {
  follower_id: number;
  following_id: number;
  created_at: string;
}

export interface Community {
  id: number;
  name: string;
  description: string;
  logo_url: string;
  banner_url: string;
  game_title: string;
  owner_id: number;
  created_at: string;
  updated_at: string;
}

export interface CommunityMember {
  community_id: number;
  user_id: number;
  role: 'owner' | 'moderator' | 'member';
  created_at: string;
}

export interface Post {
  id: number;
  user_id: number;
  community_id: number | null;
  content: string;
  image_url: string | null;
  share_post_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface Like {
  post_id: number;
  user_id: number;
  created_at: string;
}

export interface Comment {
  id: number;
  post_id: number;
  user_id: number;
  content: string;
  created_at: string;
}

export interface Message {
  id: number;
  sender_id: number;
  receiver_id: number;
  content: string;
  is_read: number; // 0 ou 1
  created_at: string;
}

export interface Notification {
  id: number;
  user_id: number;
  type: 'like' | 'comment' | 'follow' | 'mention';
  sender_id: number;
  post_id: number | null;
  is_read: number; // 0 ou 1
  created_at: string;
}

interface DBStructure {
  users: User[];
  follows: Follow[];
  communities: Community[];
  community_members: CommunityMember[];
  posts: Post[];
  likes: Like[];
  comments: Comment[];
  messages: Message[];
  notifications: Notification[];
}

const defaultDB: DBStructure = {
  users: [],
  follows: [],
  communities: [],
  community_members: [],
  posts: [],
  likes: [],
  comments: [],
  messages: [],
  notifications: []
};

// Carrega ou inicializa o banco de dados
class DatabaseConnection {
  private data: DBStructure = { ...defaultDB };

  constructor() {
    this.init();
  }

  private init() {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    if (fs.existsSync(DB_PATH)) {
      try {
        const raw = fs.readFileSync(DB_PATH, 'utf8');
        this.data = JSON.parse(raw);
        // Garantir campos padrão se estiverem incompletos
        this.data = { ...defaultDB, ...this.data };
      } catch (err) {
        console.error('Falha ao ler database.json, resetando...', err);
        this.seed();
      }
    } else {
      this.seed();
    }
  }

  private save() {
    try {
      fs.writeFileSync(DB_PATH, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (err) {
      console.error('Erro ao salvar no arquivo database.json:', err);
    }
  }

  public get<K extends keyof DBStructure>(table: K): DBStructure[K] {
    return this.data[table];
  }

  public set<K extends keyof DBStructure>(table: K, value: DBStructure[K]) {
    this.data[table] = value;
    this.save();
  }

  // Método query para emular o mysql2/promise e manter compatibilidade com sql
  public async query(sql: string, params: any[] = []): Promise<any> {
    const normalized = sql.trim().replace(/\s+/g, ' ').toUpperCase();
    
    // Simulação genérica de query com base nos repositórios para garantir 100% de estabilidade
    // Vamos registrar as queries no console para facilidade de debug
    console.log(`[SQL Query Emulated] ${sql} | Params:`, params);

    // 1. SELECT queries
    if (normalized.startsWith('SELECT')) {
      return this.handleSelectQuery(sql, params);
    }
    
    // 2. INSERT queries
    if (normalized.startsWith('INSERT')) {
      return this.handleInsertQuery(sql, params);
    }

    // 3. UPDATE queries
    if (normalized.startsWith('UPDATE')) {
      return this.handleUpdateQuery(sql, params);
    }

    // 4. DELETE queries
    if (normalized.startsWith('DELETE')) {
      return this.handleDeleteQuery(sql, params);
    }

    return [[]]; // Retorna estrutura padrão
  }

  private handleSelectQuery(sql: string, params: any[]): any[] {
    const queryLower = sql.toLowerCase();

    // Roteamento ad-hoc simples para queries mais comuns dos repositórios
    if (queryLower.includes('from users')) {
      if (queryLower.includes('email = ?')) {
        const user = this.data.users.find(u => u.email.toLowerCase() === params[0]?.toString().toLowerCase());
        return [user ? [user] : []];
      }
      if (queryLower.includes('username = ?')) {
        const user = this.data.users.find(u => u.username.toLowerCase() === params[0]?.toString().toLowerCase());
        return [user ? [user] : []];
      }
      if (queryLower.includes('id = ?')) {
        const user = this.data.users.find(u => u.id === Number(params[0]));
        return [user ? [user] : []];
      }
      if (queryLower.includes('username like ?') || queryLower.includes('bio like ?')) {
        const queryTerm = params[0]?.replace(/%/g, '').toLowerCase() || '';
        const results = this.data.users.filter(u => 
          u.username.toLowerCase().includes(queryTerm) || 
          (u.bio && u.bio.toLowerCase().includes(queryTerm))
        );
        return [results];
      }
      return [this.data.users];
    }

    if (queryLower.includes('from follows')) {
      if (queryLower.includes('follower_id = ? and following_id = ?')) {
        const follow = this.data.follows.find(f => f.follower_id === Number(params[0]) && f.following_id === Number(params[1]));
        return [follow ? [follow] : []];
      }
      if (queryLower.includes('follower_id = ?')) {
        const list = this.data.follows.filter(f => f.follower_id === Number(params[0]));
        return [list];
      }
      if (queryLower.includes('following_id = ?')) {
        const list = this.data.follows.filter(f => f.following_id === Number(params[0]));
        return [list];
      }
      return [this.data.follows];
    }

    if (queryLower.includes('from communities')) {
      if (queryLower.includes('id = ?')) {
        const comm = this.data.communities.find(c => c.id === Number(params[0]));
        return [comm ? [comm] : []];
      }
      if (queryLower.includes('name = ?')) {
        const comm = this.data.communities.find(c => c.name.toLowerCase() === params[0]?.toString().toLowerCase());
        return [comm ? [comm] : []];
      }
      if (queryLower.includes('name like ?') || queryLower.includes('game_title like ?')) {
        const queryTerm = params[0]?.replace(/%/g, '').toLowerCase() || '';
        const results = this.data.communities.filter(c => 
          c.name.toLowerCase().includes(queryTerm) || 
          c.game_title.toLowerCase().includes(queryTerm)
        );
        return [results];
      }
      return [this.data.communities];
    }

    if (queryLower.includes('from community_members')) {
      if (queryLower.includes('community_id = ? and user_id = ?')) {
        const member = this.data.community_members.find(m => m.community_id === Number(params[0]) && m.user_id === Number(params[1]));
        return [member ? [member] : []];
      }
      if (queryLower.includes('community_id = ?')) {
        const members = this.data.community_members.filter(m => m.community_id === Number(params[0]));
        return [members];
      }
      if (queryLower.includes('user_id = ?')) {
        const memberships = this.data.community_members.filter(m => m.user_id === Number(params[0]));
        return [memberships];
      }
      return [this.data.community_members];
    }

    if (queryLower.includes('from posts')) {
      if (queryLower.includes('id = ?')) {
        const post = this.data.posts.find(p => p.id === Number(params[0]));
        return [post ? [post] : []];
      }
      if (queryLower.includes('community_id = ?')) {
        const list = this.data.posts.filter(p => p.community_id === Number(params[0]));
        return [list.sort((a, b) => b.id - a.id)];
      }
      if (queryLower.includes('content like ?')) {
        const queryTerm = params[0]?.replace(/%/g, '').toLowerCase() || '';
        const list = this.data.posts.filter(p => p.content.toLowerCase().includes(queryTerm));
        return [list.sort((a, b) => b.id - a.id)];
      }
      return [this.data.posts.sort((a, b) => b.id - a.id)];
    }

    if (queryLower.includes('from likes')) {
      if (queryLower.includes('post_id = ? and user_id = ?')) {
        const like = this.data.likes.find(l => l.post_id === Number(params[0]) && l.user_id === Number(params[1]));
        return [like ? [like] : []];
      }
      if (queryLower.includes('post_id = ?')) {
        const likes = this.data.likes.filter(l => l.post_id === Number(params[0]));
        return [likes];
      }
      return [this.data.likes];
    }

    if (queryLower.includes('from comments')) {
      if (queryLower.includes('post_id = ?')) {
        const list = this.data.comments.filter(c => c.post_id === Number(params[0]));
        return [list.sort((a, b) => a.id - b.id)];
      }
      return [this.data.comments];
    }

    if (queryLower.includes('from messages')) {
      if (queryLower.includes('(sender_id = ? and receiver_id = ?)') || queryLower.includes('(sender_id = ? and receiver_id = ?) or')) {
        const u1 = Number(params[0]);
        const u2 = Number(params[1]);
        const u3 = Number(params[2]);
        const u4 = Number(params[3]);
        
        const list = this.data.messages.filter(m => 
          (m.sender_id === u1 && m.receiver_id === u2) || 
          (m.sender_id === u3 && m.receiver_id === u4)
        );
        return [list.sort((a, b) => a.id - b.id)];
      }
      return [this.data.messages];
    }

    if (queryLower.includes('from notifications')) {
      if (queryLower.includes('user_id = ?')) {
        let list = this.data.notifications.filter(n => n.user_id === Number(params[0]));
        if (queryLower.includes('is_read = 0')) {
          list = list.filter(n => n.is_read === 0);
        }
        return [list.sort((a, b) => b.id - a.id)];
      }
      return [this.data.notifications];
    }

    return [[]];
  }

  private handleInsertQuery(sql: string, params: any[]): any {
    const queryLower = sql.toLowerCase();

    if (queryLower.includes('insert into users')) {
      // Ex: INSERT INTO users (username, email, password_hash, avatar_url, banner_url, bio, favorite_games, platforms, game_tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      const id = this.data.users.length > 0 ? Math.max(...this.data.users.map(u => u.id)) + 1 : 1;
      const newUser: User = {
        id,
        username: params[0],
        email: params[1],
        password_hash: params[2],
        avatar_url: params[3] || '/uploads/default-avatar.png',
        banner_url: params[4] || '/uploads/default-banner.png',
        bio: params[5] || null,
        favorite_games: typeof params[6] === 'string' ? JSON.parse(params[6]) : (params[6] || []),
        platforms: typeof params[7] === 'string' ? JSON.parse(params[7]) : (params[7] || []),
        game_tags: typeof params[8] === 'string' ? JSON.parse(params[8]) : (params[8] || []),
        refresh_token: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      this.data.users.push(newUser);
      this.save();
      return [{ insertId: id, affectedRows: 1 }];
    }

    if (queryLower.includes('insert into follows')) {
      const follower_id = Number(params[0]);
      const following_id = Number(params[1]);
      
      const exists = this.data.follows.some(f => f.follower_id === follower_id && f.following_id === following_id);
      if (!exists) {
        this.data.follows.push({
          follower_id,
          following_id,
          created_at: new Date().toISOString()
        });
        this.save();
      }
      return [{ affectedRows: 1 }];
    }

    if (queryLower.includes('insert into communities')) {
      const id = this.data.communities.length > 0 ? Math.max(...this.data.communities.map(c => c.id)) + 1 : 1;
      const newComm: Community = {
        id,
        name: params[0],
        description: params[1],
        logo_url: params[2] || '/uploads/default-community.png',
        banner_url: params[3] || '/uploads/default-community-banner.png',
        game_title: params[4],
        owner_id: Number(params[5]),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      this.data.communities.push(newComm);
      
      // Auto-join as owner
      this.data.community_members.push({
        community_id: id,
        user_id: newComm.owner_id,
        role: 'owner',
        created_at: new Date().toISOString()
      });
      
      this.save();
      return [{ insertId: id, affectedRows: 1 }];
    }

    if (queryLower.includes('insert into community_members')) {
      const community_id = Number(params[0]);
      const user_id = Number(params[1]);
      const role = params[2] || 'member';

      const exists = this.data.community_members.some(m => m.community_id === community_id && m.user_id === user_id);
      if (!exists) {
        this.data.community_members.push({
          community_id,
          user_id,
          role,
          created_at: new Date().toISOString()
        });
        this.save();
      }
      return [{ affectedRows: 1 }];
    }

    if (queryLower.includes('insert into posts')) {
      const id = this.data.posts.length > 0 ? Math.max(...this.data.posts.map(p => p.id)) + 1 : 1;
      const newPost: Post = {
        id,
        user_id: Number(params[0]),
        community_id: params[1] ? Number(params[1]) : null,
        content: params[2],
        image_url: params[3] || null,
        share_post_id: params[4] ? Number(params[4]) : null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      this.data.posts.push(newPost);
      this.save();
      return [{ insertId: id, affectedRows: 1 }];
    }

    if (queryLower.includes('insert into likes')) {
      const post_id = Number(params[0]);
      const user_id = Number(params[1]);

      const exists = this.data.likes.some(l => l.post_id === post_id && l.user_id === user_id);
      if (!exists) {
        this.data.likes.push({
          post_id,
          user_id,
          created_at: new Date().toISOString()
        });
        this.save();
      }
      return [{ affectedRows: 1 }];
    }

    if (queryLower.includes('insert into comments')) {
      const id = this.data.comments.length > 0 ? Math.max(...this.data.comments.map(c => c.id)) + 1 : 1;
      const newComment: Comment = {
        id,
        post_id: Number(params[0]),
        user_id: Number(params[1]),
        content: params[2],
        created_at: new Date().toISOString()
      };
      this.data.comments.push(newComment);
      this.save();
      return [{ insertId: id, affectedRows: 1 }];
    }

    if (queryLower.includes('insert into messages')) {
      const id = this.data.messages.length > 0 ? Math.max(...this.data.messages.map(m => m.id)) + 1 : 1;
      const newMessage: Message = {
        id,
        sender_id: Number(params[0]),
        receiver_id: Number(params[1]),
        content: params[2],
        is_read: 0,
        created_at: new Date().toISOString()
      };
      this.data.messages.push(newMessage);
      this.save();
      return [{ insertId: id, affectedRows: 1 }];
    }

    if (queryLower.includes('insert into notifications')) {
      const id = this.data.notifications.length > 0 ? Math.max(...this.data.notifications.map(n => n.id)) + 1 : 1;
      const newNotif: Notification = {
        id,
        user_id: Number(params[0]),
        type: params[1],
        sender_id: Number(params[2]),
        post_id: params[3] ? Number(params[3]) : null,
        is_read: 0,
        created_at: new Date().toISOString()
      };
      this.data.notifications.push(newNotif);
      this.save();
      return [{ insertId: id, affectedRows: 1 }];
    }

    return [{ affectedRows: 0 }];
  }

  private handleUpdateQuery(sql: string, params: any[]): any {
    const queryLower = sql.toLowerCase();

    if (queryLower.includes('update users')) {
      if (queryLower.includes('refresh_token = ? where id = ?')) {
        const token = params[0];
        const id = Number(params[1]);
        const user = this.data.users.find(u => u.id === id);
        if (user) {
          user.refresh_token = token;
          user.updated_at = new Date().toISOString();
          this.save();
          return [{ affectedRows: 1 }];
        }
      }
      
      if (queryLower.includes('avatar_url = ?') && queryLower.includes('banner_url = ?')) {
        // Full profile update
        // avatar_url = ?, banner_url = ?, bio = ?, favorite_games = ?, platforms = ?, game_tags = ? where id = ?
        const avatar = params[0];
        const banner = params[1];
        const bio = params[2];
        const games = typeof params[3] === 'string' ? JSON.parse(params[3]) : params[3];
        const platforms = typeof params[4] === 'string' ? JSON.parse(params[4]) : params[4];
        const tags = typeof params[5] === 'string' ? JSON.parse(params[5]) : params[5];
        const id = Number(params[6]);

        const user = this.data.users.find(u => u.id === id);
        if (user) {
          user.avatar_url = avatar;
          user.banner_url = banner;
          user.bio = bio;
          user.favorite_games = games || [];
          user.platforms = platforms || [];
          user.game_tags = tags || [];
          user.updated_at = new Date().toISOString();
          this.save();
          return [{ affectedRows: 1 }];
        }
      }
    }

    if (queryLower.includes('update community_members')) {
      if (queryLower.includes('role = ? where community_id = ? and user_id = ?')) {
        const role = params[0];
        const commId = Number(params[1]);
        const userId = Number(params[2]);
        const member = this.data.community_members.find(m => m.community_id === commId && m.user_id === userId);
        if (member) {
          member.role = role;
          this.save();
          return [{ affectedRows: 1 }];
        }
      }
    }

    if (queryLower.includes('update messages')) {
      if (queryLower.includes('is_read = 1 where receiver_id = ? and sender_id = ?')) {
        const receiver = Number(params[0]);
        const sender = Number(params[1]);
        let affected = 0;
        this.data.messages.forEach(m => {
          if (m.receiver_id === receiver && m.sender_id === sender && m.is_read === 0) {
            m.is_read = 1;
            affected++;
          }
        });
        if (affected > 0) this.save();
        return [{ affectedRows: affected }];
      }
    }

    if (queryLower.includes('update notifications')) {
      if (queryLower.includes('is_read = 1 where user_id = ?')) {
        const userId = Number(params[0]);
        let affected = 0;
        this.data.notifications.forEach(n => {
          if (n.user_id === userId && n.is_read === 0) {
            n.is_read = 1;
            affected++;
          }
        });
        if (affected > 0) this.save();
        return [{ affectedRows: affected }];
      }
    }

    return [{ affectedRows: 0 }];
  }

  private handleDeleteQuery(sql: string, params: any[]): any {
    const queryLower = sql.toLowerCase();

    if (queryLower.includes('delete from follows')) {
      const follower = Number(params[0]);
      const following = Number(params[1]);
      const initialLen = this.data.follows.length;
      this.data.follows = this.data.follows.filter(f => !(f.follower_id === follower && f.following_id === following));
      if (this.data.follows.length !== initialLen) {
        this.save();
        return [{ affectedRows: 1 }];
      }
    }

    if (queryLower.includes('delete from community_members')) {
      const commId = Number(params[0]);
      const userId = Number(params[1]);
      const initialLen = this.data.community_members.length;
      this.data.community_members = this.data.community_members.filter(m => !(m.community_id === commId && m.user_id === userId));
      if (this.data.community_members.length !== initialLen) {
        this.save();
        return [{ affectedRows: 1 }];
      }
    }

    if (queryLower.includes('delete from likes')) {
      const postId = Number(params[0]);
      const userId = Number(params[1]);
      const initialLen = this.data.likes.length;
      this.data.likes = this.data.likes.filter(l => !(l.post_id === postId && l.user_id === userId));
      if (this.data.likes.length !== initialLen) {
        this.save();
        return [{ affectedRows: 1 }];
      }
    }

    if (queryLower.includes('delete from posts')) {
      const id = Number(params[0]);
      const initialLen = this.data.posts.length;
      this.data.posts = this.data.posts.filter(p => p.id !== id);
      
      // Cascade delete likes and comments
      this.data.likes = this.data.likes.filter(l => l.post_id !== id);
      this.data.comments = this.data.comments.filter(c => c.post_id !== id);
      this.data.notifications = this.data.notifications.filter(n => n.post_id !== id);

      if (this.data.posts.length !== initialLen) {
        this.save();
        return [{ affectedRows: 1 }];
      }
    }

    return [{ affectedRows: 0 }];
  }

  // Sementação dos dados iniciais solicitados (5 usuários, 3 comunidades, 15 posts)
  private seed() {
    console.log('Semeando dados iniciais no banco de dados GameHub...');
    
    // Senha padrão criptografada: "123456"
    const salt = bcrypt.genSaltSync(10);
    const passHash = bcrypt.hashSync('123456', salt);

    // 5 Usuários
    const seedUsers: User[] = [
      {
        id: 1,
        username: 'faker_fan',
        email: 'faker@gamehub.com',
        password_hash: passHash,
        avatar_url: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=150&auto=format&fit=crop&q=80',
        banner_url: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&auto=format&fit=crop&q=80',
        bio: 'Fã incondicional de eSports, focado em League of Legends. Mid laner nas horas vagas.',
        favorite_games: ['League of Legends', 'VALORANT', 'TFT'],
        platforms: ['PC'],
        game_tags: ['MOBA', 'FPS', 'Competitivo'],
        refresh_token: null,
        created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 2,
        username: 'cyber_geralt',
        email: 'geralt@gamehub.com',
        password_hash: passHash,
        avatar_url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        banner_url: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&auto=format&fit=crop&q=80',
        bio: 'Aventureiro profissional de RPGs. Atualmente platinando The Witcher 3 e Elden Ring.',
        favorite_games: ['The Witcher 3', 'Elden Ring', 'Cyberpunk 2077'],
        platforms: ['PlayStation', 'PC'],
        game_tags: ['RPG', 'Mundo Aberto', 'Singleplayer'],
        refresh_token: null,
        created_at: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 3,
        username: 'pixel_lara',
        email: 'lara@gamehub.com',
        password_hash: passHash,
        avatar_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
        banner_url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&auto=format&fit=crop&q=80',
        bio: 'Speedrunner e caçadora de segredos. Amo jogos indie e clássicos retrô.',
        favorite_games: ['Celeste', 'Hollow Knight', 'Super Metroid'],
        platforms: ['Nintendo Switch', 'PC'],
        game_tags: ['Indie', 'Plataforma', 'Metroidvania'],
        refresh_token: null,
        created_at: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 4,
        username: 'master_chief_br',
        email: 'chief@gamehub.com',
        password_hash: passHash,
        avatar_url: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
        banner_url: 'https://images.unsplash.com/photo-1612287230202-1bf1d85d1bdf?w=800&auto=format&fit=crop&q=80',
        bio: 'Jogador veterano de FPS. Halo é religião, mas curto um CS2 competitivo também.',
        favorite_games: ['Halo Infinite', 'Counter-Strike 2', 'Apex Legends'],
        platforms: ['Xbox', 'PC'],
        game_tags: ['FPS', 'Tiro', 'Multiplayer'],
        refresh_token: null,
        created_at: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 5,
        username: 'indie_dev_joao',
        email: 'joao@gamehub.com',
        password_hash: passHash,
        avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        banner_url: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=800&auto=format&fit=crop&q=80',
        bio: 'Desenvolvedor independente de jogos. Vamos falar sobre game design e pixel art!',
        favorite_games: ['Stardew Valley', 'Terraria', 'Hades'],
        platforms: ['PC', 'Nintendo Switch', 'PlayStation'],
        game_tags: ['Indie', 'Roguelike', 'Casual'],
        refresh_token: null,
        created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      }
    ];

    // 3 Comunidades
    const seedCommunities: Community[] = [
      {
        id: 1,
        name: 'League of Legends BR',
        description: 'A maior comunidade brasileira de LoL. Encontre seu duo, discuta patches e compartilhe suas melhores jogadas na rota do meio!',
        logo_url: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=150&auto=format&fit=crop&q=80',
        banner_url: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&auto=format&fit=crop&q=80',
        game_title: 'League of Legends',
        owner_id: 1,
        created_at: new Date(Date.now() - 28 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 2,
        name: 'Elden Ring Hub',
        description: 'Comunidade dedicada aos Maculados em busca do Trono Prístino. Dicas de builds, chefes e lore profunda.',
        logo_url: 'https://images.unsplash.com/photo-1612287230202-1bf1d85d1bdf?w=150&auto=format&fit=crop&q=80',
        banner_url: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&auto=format&fit=crop&q=80',
        game_title: 'Elden Ring',
        owner_id: 2,
        created_at: new Date(Date.now() - 23 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 3,
        name: 'Indie Games Dev & Play',
        description: 'Um espaço para desenvolvedores e jogadores apaixonados por jogos indies. Compartilhe seu progresso, feedback ou jogue lançamentos!',
        logo_url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=150&auto=format&fit=crop&q=80',
        banner_url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&auto=format&fit=crop&q=80',
        game_title: 'Vários (Indie)',
        owner_id: 5,
        created_at: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      }
    ];

    // Comunidades membros padrão
    const seedMembers: CommunityMember[] = [
      { community_id: 1, user_id: 1, role: 'owner', created_at: new Date().toISOString() },
      { community_id: 1, user_id: 4, role: 'moderator', created_at: new Date().toISOString() },
      { community_id: 1, user_id: 2, role: 'member', created_at: new Date().toISOString() },
      
      { community_id: 2, user_id: 2, role: 'owner', created_at: new Date().toISOString() },
      { community_id: 2, user_id: 3, role: 'member', created_at: new Date().toISOString() },
      { community_id: 2, user_id: 5, role: 'member', created_at: new Date().toISOString() },
      
      { community_id: 3, user_id: 5, role: 'owner', created_at: new Date().toISOString() },
      { community_id: 3, user_id: 3, role: 'moderator', created_at: new Date().toISOString() },
      { community_id: 3, user_id: 1, role: 'member', created_at: new Date().toISOString() }
    ];

    // Seguir/Seguidores
    const seedFollows: Follow[] = [
      { follower_id: 1, following_id: 2, created_at: new Date().toISOString() }, // Faker segue Geralt
      { follower_id: 1, following_id: 4, created_at: new Date().toISOString() }, // Faker segue Chief
      { follower_id: 2, following_id: 1, created_at: new Date().toISOString() }, // Geralt segue Faker
      { follower_id: 2, following_id: 5, created_at: new Date().toISOString() }, // Geralt segue Joao
      { follower_id: 3, following_id: 5, created_at: new Date().toISOString() }, // Lara segue Joao
      { follower_id: 4, following_id: 1, created_at: new Date().toISOString() }, // Chief segue Faker
      { follower_id: 5, following_id: 3, created_at: new Date().toISOString() }  // Joao segue Lara
    ];

    // 15 Posts (distribuídos entre feed geral e comunidades)
    const seedPosts: Post[] = [
      {
        id: 1,
        user_id: 1,
        community_id: null,
        content: 'Galera, vocês viram as novas notas de atualização do patch do LoL? A build de Letalidade na Jinx tá muito forte, recomendo testarem antes que dêem nerf!',
        image_url: null,
        share_post_id: null,
        created_at: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 2,
        user_id: 2,
        community_id: 2,
        content: 'Finalmente venci a Malenia sem tomar hit no nível 1! Foram mais de 150 tentativas, mas com paciência e a build certa de sangramento deu tudo certo. Que obra de arte de jogo!',
        image_url: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600&auto=format&fit=crop&q=80',
        share_post_id: null,
        created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 3,
        user_id: 3,
        community_id: null,
        content: 'Bati meu recorde pessoal em Celeste ontem! Completei o capítulo 1 em menos de 1 minuto e meio. Próximo passo é tentar o Golden Strawberry.',
        image_url: null,
        share_post_id: null,
        created_at: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 4,
        user_id: 4,
        community_id: null,
        content: 'Procurando duo ou squad para subir de patente no Counter-Strike 2 hoje à noite. Sou xerife, mas jogo de boa com qualquer nível focado em vencer. Manda DM!',
        image_url: null,
        share_post_id: null,
        created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 5,
        user_id: 5,
        community_id: 3,
        content: 'Trabalhando na arte de um novo bioma de floresta corrompida para o meu jogo de plataforma. O que acham dessa paleta de cores roxa e verde neon?',
        image_url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=600&auto=format&fit=crop&q=80',
        share_post_id: null,
        created_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 6,
        user_id: 1,
        community_id: 1,
        content: 'Seletivas pro campeonato interno da comunidade de LoL abrem neste sábado! Monte sua equipe de 5 e registre-se. Teremos premiação simbólica em RP para os vencedores.',
        image_url: null,
        share_post_id: null,
        created_at: new Date(Date.now() - 3.5 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 7,
        user_id: 3,
        community_id: 3,
        content: 'Stardew Valley é simplesmente terapêutico. Já tenho mais de 200 horas de fazenda e ainda descubro novos diálogos e segredos. Alguém aí curte jogar co-op?',
        image_url: null,
        share_post_id: null,
        created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 8,
        user_id: 2,
        community_id: null,
        content: 'Mal posso esperar pela próxima DLC do Cyberpunk. A CD Projekt RED realmente se redimiu com Phantom Liberty. Que história fantástica!',
        image_url: null,
        share_post_id: null,
        created_at: new Date(Date.now() - 2.5 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 9,
        user_id: 4,
        community_id: null,
        content: 'Tiro perfeito de Sniper ontem na Ranked do Apex Legends! Deitei o squad inteiro que tava tentando ruspar a gente de tirolesa. Sensação boa demais.',
        image_url: null,
        share_post_id: null,
        created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 10,
        user_id: 5,
        community_id: null,
        content: 'Lançando um playtest fechado do meu jogo na Steam na semana que vem! Quem quiser testar de graça e dar feedbacks valiosos de game design, comenta aqui que eu envio a chave.',
        image_url: null,
        share_post_id: null,
        created_at: new Date(Date.now() - 1.5 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 11,
        user_id: 2,
        community_id: null,
        content: 'Quais são os RPGs clássicos mais subestimados na opinião de vocês? Quero começar algo novo nesse final de semana de frio.',
        image_url: null,
        share_post_id: null,
        created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 12,
        user_id: 3,
        community_id: null,
        content: 'O design de níveis de Hollow Knight é simplesmente impecável. A forma como o mapa se interconecta sem telas de carregamento é genial demais.',
        image_url: null,
        share_post_id: null,
        created_at: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 13,
        user_id: 1,
        community_id: null,
        content: 'Olha que jogada absurda do Faker no mundial hoje! O cara desviou de 4 habilidades no reflexo puro. Ele continua sendo o Rei indiscutível.',
        image_url: null,
        share_post_id: null,
        created_at: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 14,
        user_id: 4,
        community_id: 1,
        content: 'O novo campeão de League of Legends parece muito divertido de jogar, mas o balanceamento de lançamento está bizarro. Praticamente imatável na selva.',
        image_url: null,
        share_post_id: null,
        created_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 15,
        user_id: 5,
        community_id: 3,
        content: 'Obrigado a todos que pediram chaves de teste para o meu jogo! Enviei as chaves por DM. Ansioso para ver o feedback de vocês e continuar polindo a gameplay!',
        image_url: null,
        share_post_id: null,
        created_at: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      }
    ];

    // Curtidas
    const seedLikes: Like[] = [
      { post_id: 2, user_id: 1, created_at: new Date().toISOString() },
      { post_id: 2, user_id: 3, created_at: new Date().toISOString() },
      { post_id: 2, user_id: 5, created_at: new Date().toISOString() },
      
      { post_id: 5, user_id: 3, created_at: new Date().toISOString() },
      { post_id: 5, user_id: 2, created_at: new Date().toISOString() },
      
      { post_id: 10, user_id: 1, created_at: new Date().toISOString() },
      { post_id: 10, user_id: 2, created_at: new Date().toISOString() },
      { post_id: 10, user_id: 3, created_at: new Date().toISOString() },
      
      { post_id: 13, user_id: 4, created_at: new Date().toISOString() },
      { post_id: 15, user_id: 3, created_at: new Date().toISOString() }
    ];

    // Comentários
    const seedComments: Comment[] = [
      {
        id: 1,
        post_id: 2,
        user_id: 1,
        content: 'Parabéns mano! Malenia no nível 1 sem levar hit é lendário. Eu com summon penei pra caramba kkk',
        created_at: new Date(Date.now() - 6.8 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 2,
        post_id: 2,
        user_id: 3,
        content: 'Incrível demais! Você filmou? Quero ver os desvios da Waterfowl Dance.',
        created_at: new Date(Date.now() - 6.5 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 3,
        post_id: 5,
        user_id: 3,
        content: 'Nossa, amei essa paleta! O contraste está fantástico. Dá uma vibe de floresta misteriosa cibernética.',
        created_at: new Date(Date.now() - 3.8 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 4,
        post_id: 10,
        user_id: 2,
        content: 'Opa, quero muito testar! Sou fã de roguelikes e posso dar um feedback legal de combate.',
        created_at: new Date(Date.now() - 1.4 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 5,
        post_id: 10,
        user_id: 3,
        content: 'Quero uma chave também! O estilo artístico está lindo.',
        created_at: new Date(Date.now() - 1.3 * 24 * 60 * 60 * 1000).toISOString()
      }
    ];

    // Mensagens (chat histórico entre Faker e Geralt)
    const seedMessages: Message[] = [
      {
        id: 1,
        sender_id: 1,
        receiver_id: 2,
        content: 'E aí Geralt, beleza? Vi seu post da Malenia no nível 1, brabo demais!',
        is_read: 1,
        created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 2,
        sender_id: 2,
        receiver_id: 1,
        content: 'Fala Faker! Valeu mano. Deu um trabalho absurdo, mas a sensação de conseguir é sem igual.',
        is_read: 1,
        created_at: new Date(Date.now() - 1.9 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 3,
        sender_id: 1,
        receiver_id: 2,
        content: 'Imagino! Tá jogando mais o que ultimamente além de Elden Ring? Algum competitivo?',
        is_read: 1,
        created_at: new Date(Date.now() - 1.8 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 4,
        sender_id: 2,
        receiver_id: 1,
        content: 'Cara, de vez em quando eu jogo um LoL de leve pra descontrair, mas meu forte são os RPGs mesmo. E você, treinando muito pro campeonato?',
        is_read: 1,
        created_at: new Date(Date.now() - 1.7 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 5,
        sender_id: 1,
        receiver_id: 2,
        content: 'Sempre! O cenário competitivo não para. Se um dia animar de jogar umas casuais, só avisar que montamos a party.',
        is_read: 1,
        created_at: new Date(Date.now() - 1.6 * 24 * 60 * 60 * 1000).toISOString()
      }
    ];

    // Notificações
    const seedNotifs: Notification[] = [
      {
        id: 1,
        user_id: 2,
        type: 'like',
        sender_id: 1,
        post_id: 2,
        is_read: 1,
        created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 2,
        user_id: 2,
        type: 'comment',
        sender_id: 1,
        post_id: 2,
        is_read: 0,
        created_at: new Date(Date.now() - 6.8 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 3,
        user_id: 2,
        type: 'follow',
        sender_id: 1,
        post_id: null,
        is_read: 0,
        created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 4,
        user_id: 5,
        type: 'comment',
        sender_id: 3,
        post_id: 5,
        is_read: 1,
        created_at: new Date(Date.now() - 3.8 * 24 * 60 * 60 * 1000).toISOString()
      }
    ];

    this.data = {
      users: seedUsers,
      follows: seedFollows,
      communities: seedCommunities,
      community_members: seedMembers,
      posts: seedPosts,
      likes: seedLikes,
      comments: seedComments,
      messages: seedMessages,
      notifications: seedNotifs
    };

    this.save();
  }
}

export const db = new DatabaseConnection();
export default db;
