import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Post, Comment } from '../types';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { 
  Heart, 
  MessageSquare, 
  Share2, 
  Trash2, 
  Send,
  Users
} from 'lucide-react';

interface PostCardProps {
  post: Post;
  onDelete?: (postId: number) => void;
  onShareSuccess?: () => void;
}

export const PostCard: React.FC<PostCardProps> = ({ post, onDelete, onShareSuccess }) => {
  const { user } = useAuth();
  const [likesCount, setLikesCount] = useState(post.likes_count);
  const [isLiked, setIsLiked] = useState(post.is_liked_by_user);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [newCommentText, setNewCommentText] = useState('');
  const [sharing, setSharing] = useState(false);
  const [shareText, setShareText] = useState('');
  const [showShareModal, setShowShareModal] = useState(false);

  const handleLikeToggle = async () => {
    if (!user) return;
    try {
      if (isLiked) {
        setIsLiked(false);
        setLikesCount(prev => Math.max(0, prev - 1));
        await api.post(`/posts/${post.id}/unlike`);
      } else {
        setIsLiked(true);
        setLikesCount(prev => prev + 1);
        await api.post(`/posts/${post.id}/like`);
      }
    } catch (err) {
      console.error('Erro ao curtir/descurtir:', err);
      // Reverter estado se falhar
      setIsLiked(post.is_liked_by_user);
      setLikesCount(post.likes_count);
    }
  };

  const handleCommentsToggle = async () => {
    setCommentsOpen(!commentsOpen);
    if (!commentsOpen && comments.length === 0) {
      await fetchComments();
    }
  };

  const fetchComments = async () => {
    setLoadingComments(true);
    try {
      const res = await api.get(`/posts/${post.id}/comments`);
      setComments(res.data.comments);
    } catch (err) {
      console.error('Erro ao carregar comentários:', err);
    } finally {
      setLoadingComments(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentText.trim()) return;

    try {
      await api.post(`/posts/${post.id}/comment`, { content: newCommentText });
      setNewCommentText('');
      await fetchComments();
      post.comments_count += 1;
    } catch (err) {
      console.error('Erro ao adicionar comentário:', err);
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Deseja realmente deletar este post gamer?')) {
      try {
        await api.delete(`/posts/${post.id}`);
        if (onDelete) {
          onDelete(post.id);
        }
      } catch (err) {
        console.error('Erro ao deletar post:', err);
      }
    }
  };

  const handleShareSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSharing(true);
    try {
      await api.post('/posts/create', {
        content: shareText,
        share_post_id: post.id
      });
      setShareText('');
      setShowShareModal(false);
      alert('Post compartilhado com sucesso no seu feed!');
      if (onShareSuccess) {
        onShareSuccess();
      }
    } catch (err) {
      console.error('Erro ao compartilhar post:', err);
    } finally {
      setSharing(false);
    }
  };

  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleString('pt-BR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="bg-gamer-card border border-gamer-muted rounded-xl p-4 mb-4 shadow-lg hover:border-neon-purple/40 transition-all duration-300">
      {/* Post Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <Link to={`/profile/${post.user.username}`}>
            <img 
              src={post.user.avatar_url || '/uploads/default-avatar.png'} 
              alt={post.user.username} 
              className="w-10 h-10 rounded-full object-cover border border-gamer-muted hover:border-neon-purple transition-all duration-200"
              referrerPolicy="no-referrer"
            />
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Link to={`/profile/${post.user.username}`} className="font-display font-semibold hover:text-neon-purple transition-all duration-200 text-white">
                @{post.user.username}
              </Link>
              
              {/* Tag de Comunidade */}
              {post.community && (
                <Link 
                  to={`/communities`} 
                  className="inline-flex items-center gap-1 bg-neon-purple/20 text-neon-purple text-xs font-semibold px-2 py-0.5 rounded border border-neon-purple/30 hover:bg-neon-purple/30 transition-all duration-200"
                >
                  <Users className="w-3 h-3" />
                  <span>{post.community.name}</span>
                </Link>
              )}
            </div>
            <p className="text-[11px] text-gray-500 font-mono mt-0.5">{formatDate(post.created_at)}</p>
          </div>
        </div>

        {/* Delete button for own posts */}
        {user && post.user_id === user.id && (
          <button 
            onClick={handleDelete}
            className="text-gray-500 hover:text-neon-magenta p-1.5 rounded-lg hover:bg-gamer-muted/50 transition-all duration-200 cursor-pointer"
            title="Deletar Post"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Post Content */}
      <div className="text-gray-200 text-sm leading-relaxed whitespace-pre-wrap break-words mb-4">
        {post.content}
      </div>

      {/* Post Image */}
      {post.image_url && (
        <div className="rounded-lg overflow-hidden border border-gamer-muted mb-4 bg-gamer-dark max-h-[400px] flex items-center justify-center">
          <img 
            src={post.image_url} 
            alt="Upload do gamer" 
            className="w-full object-contain max-h-[400px]"
            referrerPolicy="no-referrer"
          />
        </div>
      )}

      {/* COMPARTILHAMENTO DE POSTS (Repost Aninhado) */}
      {post.shared_post && (
        <div className="border border-gamer-muted bg-gamer-dark/40 rounded-lg p-3.5 mb-4 hover:border-gamer-muted/80 transition-all">
          <div className="flex items-center gap-2 mb-2">
            <img 
              src={post.shared_post.user.avatar_url || '/uploads/default-avatar.png'} 
              alt={post.shared_post.user.username} 
              className="w-6 h-6 rounded-full object-cover border border-gamer-muted"
              referrerPolicy="no-referrer"
            />
            <span className="font-display text-xs font-semibold text-gray-300">
              @{post.shared_post.user.username}
            </span>
            <span className="text-[10px] text-gray-600 font-mono">
              {formatDate(post.shared_post.created_at)}
            </span>
          </div>
          <p className="text-gray-300 text-xs mb-2 line-clamp-3 break-all">{post.shared_post.content}</p>
          {post.shared_post.image_url && (
            <img 
              src={post.shared_post.image_url} 
              alt="Mídia compartilhada" 
              className="rounded max-h-48 object-cover w-full border border-gamer-muted/40"
              referrerPolicy="no-referrer"
            />
          )}
        </div>
      )}

      {/* Post Actions Row */}
      <div className="flex items-center gap-6 border-t border-gamer-muted pt-3 font-mono text-xs">
        {/* Like */}
        <button 
          onClick={handleLikeToggle}
          className={`flex items-center gap-2 transition-all duration-200 cursor-pointer ${
            isLiked ? 'text-neon-magenta scale-105 font-bold' : 'text-gray-400 hover:text-neon-magenta'
          }`}
        >
          <Heart className={`w-4 h-4 ${isLiked ? 'fill-neon-magenta text-neon-magenta' : ''}`} />
          <span>{likesCount} Curtidas</span>
        </button>

        {/* Comment count */}
        <button 
          onClick={handleCommentsToggle}
          className={`flex items-center gap-2 transition-all duration-200 cursor-pointer ${
            commentsOpen ? 'text-neon-purple font-bold' : 'text-gray-400 hover:text-neon-purple'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>{post.comments_count} Comentários</span>
        </button>

        {/* Share button */}
        {/* Só permite compartilhar se não for o próprio repost aninhado para evitar loops infinitos */}
        {!post.shared_post && (
          <button 
            onClick={() => setShowShareModal(true)}
            className="flex items-center gap-2 text-gray-400 hover:text-neon-green-accent transition-all duration-200 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>Compartilhar</span>
          </button>
        )}
      </div>

      {/* Seção de Comentários */}
      {commentsOpen && (
        <div className="mt-4 pt-4 border-t border-gamer-muted/60">
          {/* Adicionar Comentário */}
          <form onSubmit={handleAddComment} className="flex gap-2 mb-4">
            <input 
              type="text"
              placeholder="Digite seu comentário gamer..."
              value={newCommentText}
              onChange={(e) => setNewCommentText(e.target.value)}
              className="flex-grow bg-gamer-dark border border-gamer-muted rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-neon-purple transition-all"
            />
            <button 
              type="submit"
              className="bg-neon-purple hover:bg-neon-purple-hover text-white px-3.5 py-2 rounded-lg transition-all flex items-center justify-center cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Lista de Comentários */}
          {loadingComments ? (
            <p className="text-xs text-gray-500 italic">Carregando comentários...</p>
          ) : comments.length === 0 ? (
            <p className="text-xs text-gray-500 py-1">Seja o primeiro a comentar!</p>
          ) : (
            <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1">
              {comments.map((c) => (
                <div key={c.id} className="bg-gamer-dark/40 rounded-lg p-2 border border-gamer-muted/30">
                  <div className="flex items-center gap-2 mb-1">
                    {c.user && (
                      <Link to={`/profile/${c.user.username}`} className="flex items-center gap-1.5">
                        <img 
                          src={c.user.avatar_url || '/uploads/default-avatar.png'} 
                          alt={c.user.username} 
                          className="w-5 h-5 rounded-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <span className="font-display font-semibold text-xs hover:text-neon-purple text-gray-200 transition-all">
                          @{c.user.username}
                        </span>
                      </Link>
                    )}
                    <span className="text-[9px] text-gray-600 font-mono ml-auto">
                      {formatDate(c.created_at)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-300 pl-6 break-all">{c.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal de Compartilhamento */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-gamer-card border border-neon-purple/40 rounded-xl p-5 w-full max-w-lg">
            <h3 className="font-display font-bold text-lg text-white mb-3 flex items-center gap-2 border-b border-gamer-muted pb-2">
              <Share2 className="w-5 h-5 text-neon-purple" /> Compartilhar Post Gamer
            </h3>
            
            <p className="text-xs text-gray-400 mb-4">Adicione um comentário ou opinião pessoal sobre este post para compartilhar no seu feed:</p>

            <form onSubmit={handleShareSubmit} className="space-y-4">
              <textarea 
                placeholder="O que você achou disso? Digite aqui..."
                value={shareText}
                onChange={(e) => setShareText(e.target.value)}
                className="w-full bg-gamer-dark border border-gamer-muted rounded-lg p-3 text-sm focus:outline-none focus:border-neon-purple min-h-[100px] text-gray-200"
              />

              {/* Prévia do post compartilhado */}
              <div className="border border-gamer-muted/60 bg-gamer-dark/50 rounded-lg p-3 text-xs max-h-[120px] overflow-hidden opacity-80">
                <p className="font-semibold text-gray-300">@{post.user.username}</p>
                <p className="text-gray-400 mt-1 line-clamp-2">{post.content}</p>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button"
                  onClick={() => setShowShareModal(false)}
                  className="px-4 py-2 text-sm text-gray-400 hover:text-white transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={sharing}
                  className="bg-neon-purple hover:bg-neon-purple-hover text-white font-medium text-sm px-4 py-2 rounded-lg transition shadow-lg shadow-neon-purple/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {sharing ? 'Compartilhando...' : 'Compartilhar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default PostCard;
