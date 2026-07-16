import db, { Post, Like, Comment, User } from '../db';
import { userRepository } from './userRepository';

export interface PopulatedPost extends Post {
  user: {
    id: number;
    username: string;
    avatar_url: string;
  };
  community: {
    id: number;
    name: string;
  } | null;
  likes_count: number;
  comments_count: number;
  is_liked_by_user: boolean;
  shared_post: PopulatedPost | null;
}

export class PostRepository {
  async findById(id: number): Promise<Post | null> {
    const [rows] = await db.query('SELECT * FROM posts WHERE id = ?', [id]);
    return rows.length > 0 ? rows[0] : null;
  }

  async create(postData: Omit<Post, 'id' | 'created_at' | 'updated_at'>): Promise<number> {
    const [result] = await db.query(
      'INSERT INTO posts (user_id, community_id, content, image_url, share_post_id) VALUES (?, ?, ?, ?, ?)',
      [
        postData.user_id,
        postData.community_id,
        postData.content,
        postData.image_url,
        postData.share_post_id
      ]
    );
    return result.insertId;
  }

  async delete(id: number): Promise<boolean> {
    await db.query('DELETE FROM posts WHERE id = ?', [id]);
    return true;
  }

  // Obter feed (global ou de pessoas seguidas) com paginação por cursor (id)
  async getFeed(
    userId: number,
    options: { limit: number; cursor?: number; followedOnly?: boolean }
  ): Promise<PopulatedPost[]> {
    const { limit, cursor, followedOnly } = options;
    
    let allPosts: Post[] = db.get('posts');

    // Filtrar se for apenas de pessoas seguidas
    if (followedOnly) {
      const follows = db.get('follows').filter(f => f.follower_id === userId);
      const followedUserIds = follows.map(f => f.following_id);
      allPosts = allPosts.filter(p => followedUserIds.includes(p.user_id) && p.community_id === null);
    } else {
      // No feed global, mostrar posts públicos (sem comunidade) ou todos? Normalmente, posts sem comunidade ou todos. Mostramos todos para movimentar.
    }

    // Ordenar por ID decrescente (mais recente primeiro)
    let sortedPosts = [...allPosts].sort((a, b) => b.id - a.id);

    // Paginação por cursor
    if (cursor) {
      sortedPosts = sortedPosts.filter(p => p.id < cursor);
    }

    // Limitar registros
    const slicedPosts = sortedPosts.slice(0, limit);

    // Popular os posts
    const populated: PopulatedPost[] = [];
    for (const p of slicedPosts) {
      const pop = await this.populatePost(p, userId);
      if (pop) populated.push(pop);
    }

    return populated;
  }

  // Obter feed de comunidade específica com cursor
  async getCommunityFeed(
    communityId: number,
    userId: number,
    options: { limit: number; cursor?: number }
  ): Promise<PopulatedPost[]> {
    const { limit, cursor } = options;
    
    let commPosts = db.get('posts').filter(p => p.community_id === communityId);
    let sortedPosts = [...commPosts].sort((a, b) => b.id - a.id);

    if (cursor) {
      sortedPosts = sortedPosts.filter(p => p.id < cursor);
    }

    const slicedPosts = sortedPosts.slice(0, limit);

    const populated: PopulatedPost[] = [];
    for (const p of slicedPosts) {
      const pop = await this.populatePost(p, userId);
      if (pop) populated.push(pop);
    }

    return populated;
  }

  // Auxiliar para popular dados do Post (Usuário, Likes, Comentários, Repost)
  private async populatePost(post: Post, currentUserId: number): Promise<PopulatedPost | null> {
    const user = await userRepository.findById(post.user_id);
    if (!user) return null;

    const likes = db.get('likes').filter(l => l.post_id === post.id);
    const comments = db.get('comments').filter(c => c.post_id === post.id);
    const isLiked = likes.some(l => l.user_id === currentUserId);

    let communityInfo = null;
    if (post.community_id) {
      const comm = db.get('communities').find(c => c.id === post.community_id);
      if (comm) {
        communityInfo = {
          id: comm.id,
          name: comm.name
        };
      }
    }

    // Buscar post compartilhado, se aplicável
    let sharedPostPopulated: PopulatedPost | null = null;
    if (post.share_post_id) {
      const originalPost = db.get('posts').find(p => p.id === post.share_post_id);
      if (originalPost) {
        sharedPostPopulated = await this.populatePost(originalPost, currentUserId);
      }
    }

    return {
      ...post,
      user: {
        id: user.id,
        username: user.username,
        avatar_url: user.avatar_url
      },
      community: communityInfo,
      likes_count: likes.length,
      comments_count: comments.length,
      is_liked_by_user: isLiked,
      shared_post: sharedPostPopulated
    };
  }

  async like(postId: number, userId: number): Promise<boolean> {
    await db.query('INSERT INTO likes (post_id, user_id) VALUES (?, ?)', [postId, userId]);
    return true;
  }

  async unlike(postId: number, userId: number): Promise<boolean> {
    await db.query('DELETE FROM likes WHERE post_id = ? AND user_id = ?', [postId, userId]);
    return true;
  }

  async addComment(postId: number, userId: number, content: string): Promise<number> {
    const [result] = await db.query('INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)', [postId, userId, content]);
    return result.insertId;
  }

  async getComments(postId: number): Promise<any[]> {
    const [rows] = await db.query('SELECT * FROM comments WHERE post_id = ? ORDER BY id ASC', [postId]);
    const populated = [];
    for (const c of rows) {
      const user = await userRepository.findById(c.user_id);
      populated.push({
        ...c,
        user: user ? { id: user.id, username: user.username, avatar_url: user.avatar_url } : null
      });
    }
    return populated;
  }

  async search(searchTerm: string, currentUserId: number): Promise<PopulatedPost[]> {
    const [rows] = await db.query('SELECT * FROM posts WHERE content LIKE ?', [`%${searchTerm}%`]);
    const populated: PopulatedPost[] = [];
    for (const p of rows) {
      const pop = await this.populatePost(p, currentUserId);
      if (pop) populated.push(pop);
    }
    return populated;
  }
}

export const postRepository = new PostRepository();
