import db, { Community, CommunityMember, User } from '../db';
import { userRepository } from './userRepository';

export interface PopulatedCommunity extends Community {
  members_count: number;
  is_member_by_user: boolean;
  user_role: 'owner' | 'moderator' | 'member' | null;
  owner: {
    id: number;
    username: string;
    avatar_url: string;
  } | null;
}

export class CommunityRepository {
  async findById(id: number, userId: number): Promise<PopulatedCommunity | null> {
    const [rows] = await db.query('SELECT * FROM communities WHERE id = ?', [id]);
    if (rows.length === 0) return null;
    return this.populateCommunity(rows[0], userId);
  }

  async findByName(name: string, userId: number): Promise<PopulatedCommunity | null> {
    const [rows] = await db.query('SELECT * FROM communities WHERE name = ?', [name]);
    if (rows.length === 0) return null;
    return this.populateCommunity(rows[0], userId);
  }

  async create(communityData: Omit<Community, 'id' | 'created_at' | 'updated_at'>): Promise<number> {
    const [result] = await db.query(
      'INSERT INTO communities (name, description, logo_url, banner_url, game_title, owner_id) VALUES (?, ?, ?, ?, ?, ?)',
      [
        communityData.name,
        communityData.description,
        communityData.logo_url,
        communityData.banner_url,
        communityData.game_title,
        communityData.owner_id
      ]
    );
    return result.insertId;
  }

  async join(communityId: number, userId: number, role: 'owner' | 'moderator' | 'member' = 'member'): Promise<boolean> {
    await db.query('INSERT INTO community_members (community_id, user_id, role) VALUES (?, ?, ?)', [communityId, userId, role]);
    return true;
  }

  async leave(communityId: number, userId: number): Promise<boolean> {
    await db.query('DELETE FROM community_members WHERE community_id = ? AND user_id = ?', [communityId, userId]);
    return true;
  }

  async updateRole(communityId: number, userId: number, role: 'owner' | 'moderator' | 'member'): Promise<boolean> {
    await db.query('UPDATE community_members SET role = ? WHERE community_id = ? AND user_id = ?', [role, communityId, userId]);
    return true;
  }

  async getMembers(communityId: number): Promise<any[]> {
    const [rows] = await db.query('SELECT * FROM community_members WHERE community_id = ?', [communityId]);
    const membersList = [];
    for (const row of rows) {
      const user = await userRepository.findById(row.user_id);
      if (user) {
        membersList.push({
          user_id: user.id,
          username: user.username,
          avatar_url: user.avatar_url,
          bio: user.bio,
          role: row.role
        });
      }
    }
    return membersList;
  }

  async search(searchTerm: string, userId: number): Promise<PopulatedCommunity[]> {
    const [rows] = await db.query('SELECT * FROM communities WHERE name LIKE ? OR game_title LIKE ?', [`%${searchTerm}%`, `%${searchTerm}%`]);
    const list: PopulatedCommunity[] = [];
    for (const row of rows) {
      const pop = await this.populateCommunity(row, userId);
      list.push(pop);
    }
    return list;
  }

  async getUserCommunities(userId: number): Promise<PopulatedCommunity[]> {
    const [memberships] = await db.query('SELECT community_id FROM community_members WHERE user_id = ?', [userId]);
    const list: PopulatedCommunity[] = [];
    for (const mem of memberships) {
      const comm = await this.findById(mem.community_id, userId);
      if (comm) list.push(comm);
    }
    return list;
  }

  private async populateCommunity(comm: Community, userId: number): Promise<PopulatedCommunity> {
    const members = db.get('community_members').filter(m => m.community_id === comm.id);
    const userMembership = members.find(m => m.user_id === userId);
    const owner = await userRepository.findById(comm.owner_id);

    return {
      ...comm,
      members_count: members.length,
      is_member_by_user: !!userMembership,
      user_role: userMembership ? userMembership.role : null,
      owner: owner ? { id: owner.id, username: owner.username, avatar_url: owner.avatar_url } : null
    };
  }
}

export const communityRepository = new CommunityRepository();
