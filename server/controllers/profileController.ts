import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import { userRepository } from '../repositories/userRepository';
import { notificationRepository } from '../repositories/notificationRepository';

export class ProfileController {
  async getProfile(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { username } = req.params;
      const currentUserId = req.userId!;

      const user = await userRepository.findByUsername(username);
      if (!user) {
        res.status(404).json({ error: 'Perfil gamer não encontrado.' });
        return;
      }

      const isFollowing = await userRepository.isFollowing(currentUserId, user.id);
      const followers = await userRepository.getFollowers(user.id);
      const following = await userRepository.getFollowing(user.id);

      res.json({
        profile: {
          id: user.id,
          username: user.username,
          avatar_url: user.avatar_url,
          banner_url: user.banner_url,
          bio: user.bio,
          favorite_games: user.favorite_games,
          platforms: user.platforms,
          game_tags: user.game_tags,
          followers_count: followers.length,
          following_count: following.length,
          is_following: isFollowing,
          is_own_profile: currentUserId === user.id
        }
      });
    } catch (err) {
      next(err);
    }
  }

  async updateProfile(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const { bio, favorite_games, platforms, game_tags } = req.body;
      
      const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
      
      let avatar_url: string | undefined;
      let banner_url: string | undefined;

      if (files) {
        if (files['avatar'] && files['avatar'][0]) {
          avatar_url = `/uploads/${files['avatar'][0].filename}`;
        }
        if (files['banner'] && files['banner'][0]) {
          banner_url = `/uploads/${files['banner'][0].filename}`;
        }
      }

      const user = await userRepository.findById(userId);
      if (!user) {
        res.status(404).json({ error: 'Usuário não encontrado.' });
        return;
      }

      const parsedGames = typeof favorite_games === 'string' ? JSON.parse(favorite_games) : favorite_games;
      const parsedPlatforms = typeof platforms === 'string' ? JSON.parse(platforms) : platforms;
      const parsedTags = typeof game_tags === 'string' ? JSON.parse(game_tags) : game_tags;

      await userRepository.update(userId, {
        bio: bio !== undefined ? bio : user.bio,
        favorite_games: parsedGames !== undefined ? parsedGames : user.favorite_games,
        platforms: parsedPlatforms !== undefined ? parsedPlatforms : user.platforms,
        game_tags: parsedTags !== undefined ? parsedTags : user.game_tags,
        avatar_url: avatar_url || user.avatar_url,
        banner_url: banner_url || user.banner_url
      });

      const updatedUser = await userRepository.findById(userId);
      res.json({
        message: 'Perfil atualizado com sucesso!',
        user: {
          id: updatedUser?.id,
          username: updatedUser?.username,
          email: updatedUser?.email,
          avatar_url: updatedUser?.avatar_url,
          banner_url: updatedUser?.banner_url,
          bio: updatedUser?.bio,
          favorite_games: updatedUser?.favorite_games,
          platforms: updatedUser?.platforms,
          game_tags: updatedUser?.game_tags
        }
      });
    } catch (err) {
      next(err);
    }
  }

  async follow(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const followerId = req.userId!;
      const followingId = Number(req.params.userId);

      if (followerId === followingId) {
        res.status(400).json({ error: 'Você não pode seguir a si mesmo.' });
        return;
      }

      const alreadyFollowing = await userRepository.isFollowing(followerId, followingId);
      if (alreadyFollowing) {
        res.status(400).json({ error: 'Você já segue este usuário.' });
        return;
      }

      await userRepository.follow(followerId, followingId);
      
      // Criar notificação para o usuário seguido
      await notificationRepository.create(followingId, 'follow', followerId, null);

      res.json({ success: true, message: 'Usuário seguido com sucesso!' });
    } catch (err) {
      next(err);
    }
  }

  async unfollow(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const followerId = req.userId!;
      const followingId = Number(req.params.userId);

      const isFollowing = await userRepository.isFollowing(followerId, followingId);
      if (!isFollowing) {
        res.status(400).json({ error: 'Você não segue este usuário.' });
        return;
      }

      await userRepository.unfollow(followerId, followingId);
      res.json({ success: true, message: 'Você deixou de seguir o usuário!' });
    } catch (err) {
      next(err);
    }
  }

  async getFollowersList(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = Number(req.params.userId);
      const list = await userRepository.getFollowers(userId);
      const safeList = list.map(u => ({ id: u.id, username: u.username, avatar_url: u.avatar_url, bio: u.bio }));
      res.json({ followers: safeList });
    } catch (err) {
      next(err);
    }
  }

  async getFollowingList(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = Number(req.params.userId);
      const list = await userRepository.getFollowing(userId);
      const safeList = list.map(u => ({ id: u.id, username: u.username, avatar_url: u.avatar_url, bio: u.bio }));
      res.json({ following: safeList });
    } catch (err) {
      next(err);
    }
  }

  async searchUsers(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { q } = req.query;
      if (!q) {
        res.json({ users: [] });
        return;
      }
      const list = await userRepository.search(q as string);
      res.json({ users: list });
    } catch (err) {
      next(err);
    }
  }
}

export const profileController = new ProfileController();
