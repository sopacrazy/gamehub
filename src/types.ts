// Frontend/Backend Shared Types

export interface User {
  id: number;
  username: string;
  email?: string;
  avatar_url: string;
  banner_url: string;
  bio: string | null;
  favorite_games: string[];
  platforms: string[];
  game_tags: string[];
  created_at?: string;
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
  
  // Populated fields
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
  shared_post: Post | null;
}

export interface Comment {
  id: number;
  post_id: number;
  user_id: number;
  content: string;
  created_at: string;
  user: {
    id: number;
    username: string;
    avatar_url: string;
  } | null;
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
  
  // Populated fields
  members_count: number;
  is_member_by_user: boolean;
  user_role: 'owner' | 'moderator' | 'member' | null;
  owner: {
    id: number;
    username: string;
    avatar_url: string;
  } | null;
}

export interface CommunityMember {
  user_id: number;
  username: string;
  avatar_url: string;
  bio: string | null;
  role: 'owner' | 'moderator' | 'member';
}

export interface Message {
  id: number;
  sender_id: number;
  receiver_id: number;
  content: string;
  is_read: number;
  created_at: string;
}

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

export interface Notification {
  id: number;
  user_id: number;
  type: 'like' | 'comment' | 'follow' | 'mention';
  sender_id: number;
  post_id: number | null;
  is_read: number;
  created_at: string;
  sender: {
    id: number;
    username: string;
    avatar_url: string;
  } | null;
}
