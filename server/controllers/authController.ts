import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { userRepository } from '../repositories/userRepository';
import { AuthRequest } from '../middlewares/authMiddleware';

const JWT_SECRET = process.env.JWT_SECRET || 'gamehub_super_secret_access_token_key_123!';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'gamehub_super_secret_refresh_token_key_123!';

const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY = '7d';

function generateTokens(userId: number) {
  const accessToken = jwt.sign({ userId }, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY });
  const refreshToken = jwt.sign({ userId }, JWT_REFRESH_SECRET, { expiresIn: REFRESH_TOKEN_EXPIRY });
  return { accessToken, refreshToken };
}

export class AuthController {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const { username, email, password } = req.body;

      if (!username || !email || !password) {
        res.status(400).json({ error: 'Username, email e senha são obrigatórios.' });
        return;
      }

      if (username.length < 3) {
        res.status(400).json({ error: 'O nome de usuário deve ter pelo menos 3 caracteres.' });
        return;
      }

      if (password.length < 6) {
        res.status(400).json({ error: 'A senha deve ter pelo menos 6 caracteres.' });
        return;
      }

      const existingEmail = await userRepository.findByEmail(email);
      if (existingEmail) {
        res.status(400).json({ error: 'Este e-mail já está em uso.' });
        return;
      }

      const existingUsername = await userRepository.findByUsername(username);
      if (existingUsername) {
        res.status(400).json({ error: 'Este nome de usuário já está em uso.' });
        return;
      }

      const salt = await bcrypt.genSalt(10);
      const password_hash = await bcrypt.hash(password, salt);

      const userId = await userRepository.create({
        username,
        email,
        password_hash,
        avatar_url: '/uploads/default-avatar.png',
        banner_url: '/uploads/default-banner.png',
        bio: '',
        favorite_games: [],
        platforms: [],
        game_tags: []
      });

      const { accessToken, refreshToken } = generateTokens(userId);
      await userRepository.update(userId, { refresh_token: refreshToken });

      // Responder com tokens e usuário criado
      const user = await userRepository.findById(userId);

      res.status(201).json({
        accessToken,
        refreshToken,
        user: {
          id: user?.id,
          username: user?.username,
          email: user?.email,
          avatar_url: user?.avatar_url,
          banner_url: user?.banner_url,
          bio: user?.bio,
          favorite_games: user?.favorite_games,
          platforms: user?.platforms,
          game_tags: user?.game_tags
        }
      });
    } catch (err) {
      next(err);
    }
  }

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({ error: 'Email e senha são obrigatórios.' });
        return;
      }

      const user = await userRepository.findByEmail(email);
      if (!user) {
        res.status(401).json({ error: 'Credenciais inválidas.' });
        return;
      }

      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) {
        res.status(401).json({ error: 'Credenciais inválidas.' });
        return;
      }

      const { accessToken, refreshToken } = generateTokens(user.id);
      await userRepository.update(user.id, { refresh_token: refreshToken });

      res.json({
        accessToken,
        refreshToken,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          avatar_url: user.avatar_url,
          banner_url: user.banner_url,
          bio: user.bio,
          favorite_games: user.favorite_games,
          platforms: user.platforms,
          game_tags: user.game_tags
        }
      });
    } catch (err) {
      next(err);
    }
  }

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) {
        res.status(400).json({ error: 'Refresh token é obrigatório.' });
        return;
      }

      try {
        const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET) as { userId: number };
        const user = await userRepository.findById(decoded.userId);

        if (!user || user.refresh_token !== refreshToken) {
          res.status(401).json({ error: 'Refresh token inválido ou revogado.' });
          return;
        }

        const tokens = generateTokens(user.id);
        await userRepository.update(user.id, { refresh_token: tokens.refreshToken });

        res.json({
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken
        });
      } catch (err) {
        res.status(401).json({ error: 'Refresh token expirado ou inválido.' });
      }
    } catch (err) {
      next(err);
    }
  }

  async me(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const user = await userRepository.findById(userId);
      if (!user) {
        res.status(404).json({ error: 'Usuário não encontrado.' });
        return;
      }

      res.json({
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          avatar_url: user.avatar_url,
          banner_url: user.banner_url,
          bio: user.bio,
          favorite_games: user.favorite_games,
          platforms: user.platforms,
          game_tags: user.game_tags
        }
      });
    } catch (err) {
      next(err);
    }
  }

  async recoverPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const { email } = req.body;
      if (!email) {
        res.status(400).json({ error: 'O e-mail é obrigatório para recuperação.' });
        return;
      }

      const user = await userRepository.findByEmail(email);
      if (!user) {
        // Por motivos de segurança, não dizemos se o email existe ou não, mas aqui podemos simular sucesso
        res.json({ message: 'Se o e-mail estiver cadastrado, você receberá as instruções de recuperação.' });
        return;
      }

      console.log(`[MOCK EMAIL SEND] Recuperação de senha solicitada para ${email}. Link enviado: http://localhost:3000/recover-password?token=mock_token_${user.id}`);
      
      res.json({ message: 'E-mail de recuperação enviado com sucesso (simulado).' });
    } catch (err) {
      next(err);
    }
  }
}

export const authController = new AuthController();
