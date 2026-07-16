import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import { postRepository } from '../repositories/postRepository';
import { notificationRepository } from '../repositories/notificationRepository';

export class PostController {
  async create(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const { content, community_id, share_post_id } = req.body;
      const file = req.file;

      if (!content && !file && !share_post_id) {
        res.status(400).json({ error: 'O post precisa conter texto, imagem ou ser um compartilhamento.' });
        return;
      }

      const image_url = file ? `/uploads/${file.filename}` : null;
      const commId = community_id ? Number(community_id) : null;
      const shareId = share_post_id ? Number(share_post_id) : null;

      const postId = await postRepository.create({
        user_id: userId,
        community_id: commId,
        content: content || '',
        image_url,
        share_post_id: shareId
      });

      // Se for compartilhamento de post, podemos notificar o autor original do post compartilhado!
      if (shareId) {
        const originalPost = await postRepository.findById(shareId);
        if (originalPost && originalPost.user_id !== userId) {
          await notificationRepository.create(originalPost.user_id, 'mention', userId, postId);
        }
      }

      res.status(201).json({ success: true, message: 'Post criado com sucesso!', postId });
    } catch (err) {
      next(err);
    }
  }

  async delete(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const postId = Number(req.params.id);

      const post = await postRepository.findById(postId);
      if (!post) {
        res.status(404).json({ error: 'Post não encontrado.' });
        return;
      }

      if (post.user_id !== userId) {
        res.status(403).json({ error: 'Você não tem permissão para excluir este post.' });
        return;
      }

      await postRepository.delete(postId);
      res.json({ success: true, message: 'Post excluído com sucesso!' });
    } catch (err) {
      next(err);
    }
  }

  async like(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const postId = Number(req.params.id);

      const post = await postRepository.findById(postId);
      if (!post) {
        res.status(404).json({ error: 'Post não encontrado.' });
        return;
      }

      const isLiked = await postRepository.isLiked(postId, userId);
      if (isLiked) {
        res.status(400).json({ error: 'Você já curtiu este post.' });
        return;
      }

      await postRepository.like(postId, userId);

      // Criar notificação para o autor do post, se não for o próprio usuário
      if (post.user_id !== userId) {
        await notificationRepository.create(post.user_id, 'like', userId, postId);
      }

      res.json({ success: true, message: 'Post curtido!' });
    } catch (err) {
      next(err);
    }
  }

  async unlike(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const postId = Number(req.params.id);

      const post = await postRepository.findById(postId);
      if (!post) {
        res.status(404).json({ error: 'Post não encontrado.' });
        return;
      }

      const isLiked = await postRepository.isLiked(postId, userId);
      if (!isLiked) {
        res.status(400).json({ error: 'Você não curtiu este post.' });
        return;
      }

      await postRepository.unlike(postId, userId);
      res.json({ success: true, message: 'Curtida removida!' });
    } catch (err) {
      next(err);
    }
  }

  async addComment(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const postId = Number(req.params.id);
      const { content } = req.body;

      if (!content || content.trim() === '') {
        res.status(400).json({ error: 'O comentário não pode ser vazio.' });
        return;
      }

      const post = await postRepository.findById(postId);
      if (!post) {
        res.status(404).json({ error: 'Post não encontrado.' });
        return;
      }

      const commentId = await postRepository.addComment(postId, userId, content);

      // Criar notificação, se não for o próprio autor do post
      if (post.user_id !== userId) {
        await notificationRepository.create(post.user_id, 'comment', userId, postId);
      }

      res.status(201).json({ success: true, message: 'Comentário adicionado!', commentId });
    } catch (err) {
      next(err);
    }
  }

  async getComments(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const postId = Number(req.params.id);
      const comments = await postRepository.getComments(postId);
      res.json({ comments });
    } catch (err) {
      next(err);
    }
  }

  async getFeed(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const limit = req.query.limit ? Number(req.query.limit) : 10;
      const cursor = req.query.cursor ? Number(req.query.cursor) : undefined;
      const followedOnly = req.query.followedOnly === 'true';

      const posts = await postRepository.getFeed(userId, { limit, cursor, followedOnly });
      
      // O cursor para a próxima página é o ID do último post retornado
      const nextCursor = posts.length > 0 ? posts[posts.length - 1].id : null;

      res.json({
        posts,
        nextCursor
      });
    } catch (err) {
      next(err);
    }
  }

  async getCommunityFeed(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const communityId = Number(req.params.communityId);
      const limit = req.query.limit ? Number(req.query.limit) : 10;
      const cursor = req.query.cursor ? Number(req.query.cursor) : undefined;

      const posts = await postRepository.getCommunityFeed(communityId, userId, { limit, cursor });
      const nextCursor = posts.length > 0 ? posts[posts.length - 1].id : null;

      res.json({
        posts,
        nextCursor
      });
    } catch (err) {
      next(err);
    }
  }

  async searchPosts(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const { q } = req.query;
      if (!q) {
        res.json({ posts: [] });
        return;
      }
      const posts = await postRepository.search(q as string, userId);
      res.json({ posts });
    } catch (err) {
      next(err);
    }
  }
}

export const postController = new PostController();
