import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import { communityRepository } from '../repositories/communityRepository';

export class CommunityController {
  async create(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const { name, description, game_title } = req.body;
      const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;

      if (!name || !description || !game_title) {
        res.status(400).json({ error: 'Nome, descrição e jogo associado são obrigatórios.' });
        return;
      }

      const existing = await communityRepository.findByName(name, userId);
      if (existing) {
        res.status(400).json({ error: 'Já existe uma comunidade com este nome.' });
        return;
      }

      let logo_url = '/uploads/default-community.png';
      let banner_url = '/uploads/default-community-banner.png';

      if (files) {
        if (files['logo'] && files['logo'][0]) {
          logo_url = `/uploads/${files['logo'][0].filename}`;
        }
        if (files['banner'] && files['banner'][0]) {
          banner_url = `/uploads/${files['banner'][0].filename}`;
        }
      }

      const commId = await communityRepository.create({
        name,
        description,
        logo_url,
        banner_url,
        game_title,
        owner_id: userId
      });

      res.status(201).json({
        success: true,
        message: 'Comunidade criada com sucesso!',
        communityId
      });
    } catch (err) {
      next(err);
    }
  }

  async getDetails(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const communityId = Number(req.params.id);

      const comm = await communityRepository.findById(communityId, userId);
      if (!comm) {
        res.status(404).json({ error: 'Comunidade não encontrada.' });
        return;
      }

      res.json({ community: comm });
    } catch (err) {
      next(err);
    }
  }

  async join(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const communityId = Number(req.params.id);

      const comm = await communityRepository.findById(communityId, userId);
      if (!comm) {
        res.status(404).json({ error: 'Comunidade não encontrada.' });
        return;
      }

      if (comm.is_member_by_user) {
        res.status(400).json({ error: 'Você já é membro desta comunidade.' });
        return;
      }

      await communityRepository.join(communityId, userId, 'member');
      res.json({ success: true, message: 'Você entrou na comunidade!' });
    } catch (err) {
      next(err);
    }
  }

  async leave(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const communityId = Number(req.params.id);

      const comm = await communityRepository.findById(communityId, userId);
      if (!comm) {
        res.status(404).json({ error: 'Comunidade não encontrada.' });
        return;
      }

      if (!comm.is_member_by_user) {
        res.status(400).json({ error: 'Você não é membro desta comunidade.' });
        return;
      }

      if (comm.owner_id === userId) {
        res.status(400).json({ error: 'O dono da comunidade não pode sair. Transfira a posse primeiro.' });
        return;
      }

      await communityRepository.leave(communityId, userId);
      res.json({ success: true, message: 'Você saiu da comunidade.' });
    } catch (err) {
      next(err);
    }
  }

  async getMembers(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const communityId = Number(req.params.id);
      const members = await communityRepository.getMembers(communityId);
      res.json({ members });
    } catch (err) {
      next(err);
    }
  }

  async searchCommunities(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const { q } = req.query;
      
      const list = await communityRepository.search(q ? (q as string) : '', userId);
      res.json({ communities: list });
    } catch (err) {
      next(err);
    }
  }

  async getUserCommunities(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const list = await communityRepository.getUserCommunities(userId);
      res.json({ communities: list });
    } catch (err) {
      next(err);
    }
  }

  async updateRole(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const currentUserId = req.userId!;
      const communityId = Number(req.params.id);
      const { userIdToUpdate, role } = req.body;

      if (!userIdToUpdate || !role) {
        res.status(400).json({ error: 'ID do usuário e cargo são obrigatórios.' });
        return;
      }

      const comm = await communityRepository.findById(communityId, currentUserId);
      if (!comm) {
        res.status(404).json({ error: 'Comunidade não encontrada.' });
        return;
      }

      // Validar se o atual usuário é dono ou moderador para gerenciar cargos
      if (comm.user_role !== 'owner' && comm.user_role !== 'moderator') {
        res.status(403).json({ error: 'Permissão negada para atualizar cargos nesta comunidade.' });
        return;
      }

      // Dono pode alterar para moderador/membro. Moderador não pode alterar dono.
      if (role === 'owner' && comm.user_role !== 'owner') {
        res.status(403).json({ error: 'Apenas o dono pode transferir a posse da comunidade.' });
        return;
      }

      await communityRepository.updateRole(communityId, Number(userIdToUpdate), role);

      // Se transferiu a posse, rebaixar o antigo dono a moderador
      if (role === 'owner') {
        await communityRepository.updateRole(communityId, currentUserId, 'moderator');
      }

      res.json({ success: true, message: 'Cargo atualizado com sucesso!' });
    } catch (err) {
      next(err);
    }
  }
}

export const communityController = new CommunityController();
