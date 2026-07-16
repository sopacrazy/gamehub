import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Post } from '../types';
import { CreatePost } from '../components/CreatePost';
import { PostCard } from '../components/PostCard';
import { Globe, Users, Trophy, Flame } from 'lucide-react';

export const Feed: React.FC = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [followedOnly, setFollowedOnly] = useState(false);
  const [nextCursor, setNextCursor] = useState<number | null>(null);

  const fetchFeed = useCallback(async (initial = true) => {
    if (initial) {
      setLoading(true);
    } else {
      setLoadingMore(true);
    }

    try {
      const cursorParam = !initial && nextCursor ? `&cursor=${nextCursor}` : '';
      const res = await api.get(`/posts/feed?limit=6&followedOnly=${followedOnly}${cursorParam}`);
      
      if (initial) {
        setPosts(res.data.posts);
      } else {
        setPosts(prev => [...prev, ...res.data.posts]);
      }
      setNextCursor(res.data.nextCursor);
    } catch (err) {
      console.error('Erro ao carregar o feed gamer:', err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [followedOnly, nextCursor]);

  useEffect(() => {
    fetchFeed(true);
  }, [followedOnly]);

  const handlePostCreated = () => {
    fetchFeed(true);
  };

  const handlePostDeleted = (deletedId: number) => {
    setPosts(prev => prev.filter(p => p.id !== deletedId));
  };

  const handleShareSuccess = () => {
    fetchFeed(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 font-sans">
      
      {/* Coluna Esquerda: Estatísticas Rápidas do Gamer (Desktop) */}
      <div className="hidden lg:block lg:col-span-3 space-y-6">
        {user && (
          <div className="bg-gamer-card border border-gamer-muted rounded-xl p-5 shadow-lg relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-neon-purple to-neon-green-accent" />
            <div className="flex flex-col items-center text-center">
              <img 
                src={user.avatar_url || '/uploads/default-avatar.png'} 
                alt={user.username} 
                className="w-20 h-20 rounded-full border border-neon-purple object-cover mb-3"
                referrerPolicy="no-referrer"
              />
              <h3 className="font-display font-bold text-white text-lg">@{user.username}</h3>
              <p className="text-xs text-gray-500 font-mono mt-0.5">Gamer Profile</p>
              
              {user.bio ? (
                <p className="text-gray-400 text-xs mt-3 line-clamp-2 italic leading-relaxed">"{user.bio}"</p>
              ) : (
                <p className="text-gray-600 text-[11px] mt-3 italic">Nenhuma bio cadastrada.</p>
              )}
            </div>

            <div className="border-t border-gamer-muted/50 mt-4 pt-4 grid grid-cols-2 gap-2 text-center text-xs font-mono">
              <div className="bg-gamer-dark/40 rounded p-2">
                <span className="block text-gray-500 text-[10px]">PLATAFORMAS</span>
                <span className="text-neon-green-accent font-bold mt-1 block">
                  {user.platforms && user.platforms.length > 0 ? user.platforms.length : 0}
                </span>
              </div>
              <div className="bg-gamer-dark/40 rounded p-2">
                <span className="block text-gray-500 text-[10px]">FAVORITOS</span>
                <span className="text-neon-purple font-bold mt-1 block">
                  {user.favorite_games && user.favorite_games.length > 0 ? user.favorite_games.length : 0}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Card Auxiliar: Guia de Patches/Tendências */}
        <div className="bg-gamer-card border border-gamer-muted rounded-xl p-5 shadow-lg">
          <h4 className="font-display font-bold text-sm text-white mb-3 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-neon-green-accent" /> Torneios em Alta
          </h4>
          <ul className="space-y-3.5 text-xs text-gray-400">
            <li className="flex justify-between items-center bg-gamer-dark/30 p-2 rounded">
              <span>🏆 Arena LoL BR</span>
              <span className="text-[10px] text-neon-green-accent font-mono font-bold uppercase">Sábado</span>
            </li>
            <li className="flex justify-between items-center bg-gamer-dark/30 p-2 rounded">
              <span>🔫 CS2 Dust2 Cup</span>
              <span className="text-[10px] text-neon-purple font-mono font-bold uppercase">Domingo</span>
            </li>
            <li className="flex justify-between items-center bg-gamer-dark/30 p-2 rounded">
              <span>🗡️ Elden Ring Speedrun</span>
              <span className="text-[10px] text-gray-500 font-mono font-bold uppercase">Breve</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Coluna Central: Feed + Criação de Posts */}
      <div className="col-span-1 lg:col-span-6 space-y-6">
        
        {/* Abas do Feed (Global / Seguindo) */}
        <div className="bg-gamer-card border border-gamer-muted rounded-xl p-1.5 flex gap-2 shadow-md">
          <button
            onClick={() => { setFollowedOnly(false); setNextCursor(null); }}
            className={`flex-grow flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 cursor-pointer ${
              !followedOnly 
                ? 'bg-gamer-muted text-white shadow-md border border-neon-purple/20' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Globe className="w-4 h-4 text-neon-purple" />
            <span>Feed Global</span>
          </button>
          
          <button
            onClick={() => { setFollowedOnly(true); setNextCursor(null); }}
            className={`flex-grow flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 cursor-pointer ${
              followedOnly 
                ? 'bg-gamer-muted text-white shadow-md border border-neon-purple/20' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4 text-neon-green-accent-accent text-neon-green-accent" />
            <span>Quem Eu Sigo</span>
          </button>
        </div>

        {/* Caixa de Criação de Post */}
        <CreatePost onPostCreated={handlePostCreated} />

        {/* Lista de Posts */}
        {loading ? (
          <div className="flex flex-col items-center py-12 text-gray-500">
            <div className="w-8 h-8 rounded-full border-2 border-t-neon-purple border-gamer-muted animate-spin mb-4" />
            <p className="text-sm font-mono uppercase tracking-wider">Sincronizando feed da guilda...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="bg-gamer-card border border-gamer-muted rounded-xl p-8 text-center text-gray-500">
            <Users className="w-12 h-12 text-gray-600 mx-auto mb-3" />
            <p className="text-sm font-semibold">Nenhum post disponível neste feed.</p>
            <p className="text-xs text-gray-600 mt-1">Siga novos gamers ou faça uma postagem para movimentar a arena!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <PostCard 
                key={post.id} 
                post={post} 
                onDelete={handlePostDeleted}
                onShareSuccess={handleShareSuccess}
              />
            ))}

            {/* CURSOR PAGINATION CONTROL */}
            {nextCursor && (
              <div className="pt-2 text-center">
                <button
                  onClick={() => fetchFeed(false)}
                  disabled={loadingMore}
                  className="bg-gamer-card border border-gamer-muted hover:border-neon-purple text-gray-300 font-mono text-xs px-6 py-3 rounded-xl transition shadow-md hover:text-white cursor-pointer disabled:opacity-50"
                >
                  {loadingMore ? 'CARREGANDO HISTÓRICO...' : 'CARREGAR MAIS POSTS'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Coluna Direita: Gamers Ativos / Sugestões (Desktop) */}
      <div className="hidden lg:block lg:col-span-3 space-y-6">
        <div className="bg-gamer-card border border-gamer-muted rounded-xl p-5 shadow-lg">
          <h4 className="font-display font-bold text-sm text-white mb-4 flex items-center gap-2">
            <Flame className="w-4 h-4 text-neon-magenta animate-pulse" /> Jogos Populares
          </h4>
          <div className="space-y-3 font-mono text-xs text-gray-400">
            <div className="flex items-center justify-between border-b border-gamer-muted/30 pb-2">
              <span>1. League of Legends</span>
              <span className="text-gray-600 text-[10px]">142.5k Ativos</span>
            </div>
            <div className="flex items-center justify-between border-b border-gamer-muted/30 pb-2">
              <span>2. Elden Ring</span>
              <span className="text-gray-600 text-[10px]">98.3k Ativos</span>
            </div>
            <div className="flex items-center justify-between border-b border-gamer-muted/30 pb-2">
              <span>3. Counter-Strike 2</span>
              <span className="text-gray-600 text-[10px]">85.1k Ativos</span>
            </div>
            <div className="flex items-center justify-between">
              <span>4. Hollow Knight</span>
              <span className="text-gray-600 text-[10px]">33.9k Ativos</span>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};
export default Feed;
