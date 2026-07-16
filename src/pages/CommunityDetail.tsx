import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Community, Post, CommunityMember } from '../types';
import { CreatePost } from '../components/CreatePost';
import { PostCard } from '../components/PostCard';
import { 
  Users, 
  Gamepad2, 
  ArrowLeft, 
  UserMinus, 
  ShieldAlert, 
  UserCheck, 
  MessageSquare,
  Shield,
  Clock,
  Trash2
} from 'lucide-react';

export const CommunityDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [community, setCommunity] = useState<Community | null>(null);
  const [members, setMembers] = useState<CommunityMember[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'feed' | 'members'>('feed');

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const commRes = await api.get(`/communities/${id}`);
      setCommunity(commRes.data.community);

      const memRes = await api.get(`/communities/${id}/members`);
      setMembers(memRes.data.members);

      const postRes = await api.get(`/posts/feed?limit=100`);
      // Filtrar posts pertencentes a esta comunidade específica
      const communityPosts = postRes.data.posts.filter((p: Post) => p.community_id === Number(id));
      setPosts(communityPosts);
    } catch (err) {
      console.error('Erro ao carregar detalhes da comunidade:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [id]);

  const handleJoinToggle = async () => {
    if (!community) return;
    try {
      if (community.is_member_by_user) {
        await api.post(`/communities/${community.id}/leave`);
        alert(`Você saiu da guilda ${community.name}.`);
      } else {
        await api.post(`/communities/${community.id}/join`);
        alert(`Bem-vindo à guilda ${community.name}!`);
      }
      await fetchAllData();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erro ao alternar participação.');
    }
  };

  const handleUpdateRole = async (targetUserId: number, newRole: 'moderator' | 'member') => {
    try {
      await api.put(`/communities/${id}/role`, {
        userId: targetUserId,
        role: newRole
      });
      alert('Cargo atualizado com sucesso na guilda!');
      await fetchAllData();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erro ao atualizar cargo.');
    }
  };

  const handleKickMember = async (targetUserId: number) => {
    if (window.confirm('Tem certeza de que deseja expulsar este membro da guilda?')) {
      try {
        await api.delete(`/communities/${id}/kick/${targetUserId}`);
        alert('Membro expulso com sucesso.');
        await fetchAllData();
      } catch (err: any) {
        alert(err.response?.data?.error || 'Erro ao expulsar membro.');
      }
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-500 font-mono">
        <div className="w-8 h-8 rounded-full border-2 border-t-neon-purple border-gamer-muted animate-spin mb-4" />
        <p>CONECTANDO AO QG DA GUILDA...</p>
      </div>
    );
  }

  if (!community) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center text-gray-500">
        <p className="font-display font-bold text-lg">Guilda não encontrada.</p>
        <Link to="/communities" className="text-neon-purple font-mono text-xs hover:underline mt-4 inline-block">Voltar para a lista de guildas</Link>
      </div>
    );
  }

  const isOwner = community.owner_id === user?.id;
  const isModerator = community.user_role === 'moderator';

  return (
    <div className="font-sans max-w-7xl mx-auto pb-12 select-none">
      
      {/* Botão de Voltar */}
      <div className="px-4 py-3">
        <Link to="/communities" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white font-mono uppercase tracking-wider transition">
          <ArrowLeft className="w-4 h-4" /> Voltar para Guildas
        </Link>
      </div>

      {/* BANNER DA COMUNIDADE */}
      <div className="relative h-40 md:h-64 w-full bg-gamer-card border-b border-gamer-muted overflow-hidden">
        <img 
          src={community.banner_url || '/uploads/default-community-banner.png'} 
          alt={community.name} 
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-gamer-dark/90 via-transparent to-transparent" />
      </div>

      {/* INFORMAÇÕES DO CABEÇALHO */}
      <div className="max-w-6xl mx-auto px-4 relative -mt-12 md:-mt-16 z-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          
          {/* Logo e Nome da Guilda */}
          <div className="flex items-end gap-3.5">
            <img 
              src={community.logo_url || '/uploads/default-community.png'} 
              alt={community.name} 
              className="w-20 h-20 md:w-28 md:h-28 rounded-xl object-cover border-4 border-gamer-dark bg-gamer-card ring-2 ring-neon-purple"
              referrerPolicy="no-referrer"
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-display font-extrabold text-2xl md:text-3xl text-white">{community.name}</h1>
                <span className="bg-neon-purple/20 text-neon-purple border border-neon-purple/30 text-[10px] font-bold tracking-wider uppercase font-mono px-2 py-0.5 rounded">
                  {community.game_title}
                </span>
              </div>
              <p className="text-xs text-gray-400 font-mono mt-1">
                Liderado por <span className="text-neon-green-accent">@{community.owner?.username}</span>
              </p>
            </div>
          </div>

          {/* Botões de Ação */}
          <div className="flex gap-2.5 pb-2">
            <button
              onClick={handleJoinToggle}
              className={`font-semibold text-xs px-5 py-3 rounded-xl flex items-center gap-2 transition cursor-pointer ${
                community.is_member_by_user
                  ? 'bg-neon-magenta/10 border border-neon-magenta/30 text-neon-magenta hover:bg-neon-magenta/20'
                  : 'bg-neon-purple hover:bg-neon-purple-hover text-white shadow-lg shadow-neon-purple/20'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>{community.is_member_by_user ? 'Sair da Guilda' : 'Alistar-se na Guilda'}</span>
            </button>
          </div>
        </div>

        {/* Descrição / Manifesto */}
        <div className="mt-6 bg-gamer-card border border-gamer-muted rounded-xl p-5 shadow-lg">
          <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider font-mono mb-2">📜 Manifesto / Sobre nós</h4>
          <p className="text-gray-300 text-sm leading-relaxed">{community.description}</p>
          
          <div className="flex gap-4 mt-4 font-mono text-xs text-gray-500 border-t border-gamer-muted/30 pt-3">
            <div>
              Membros: <strong className="text-white">{members.length}</strong>
            </div>
            {community.is_member_by_user && (
              <div className="flex items-center gap-1.5 text-neon-green-accent">
                <Shield className="w-4 h-4" />
                <span>Cargo: {community.user_role === 'owner' ? 'Fundador / Dono' : community.user_role === 'moderator' ? 'Moderador' : 'Membro'}</span>
              </div>
            )}
          </div>
        </div>

        {/* ABAS: FEED / MEMBROS */}
        <div className="flex gap-4 border-b border-gamer-muted/60 mt-8 mb-6 font-display font-bold text-sm">
          <button
            onClick={() => setActiveTab('feed')}
            className={`pb-3 border-b-2 transition cursor-pointer ${
              activeTab === 'feed' 
                ? 'border-neon-purple text-white font-extrabold' 
                : 'border-transparent text-gray-500 hover:text-gray-300'
            }`}
          >
            Quartel General (Feed)
          </button>
          <button
            onClick={() => setActiveTab('members')}
            className={`pb-3 border-b-2 transition cursor-pointer ${
              activeTab === 'members' 
                ? 'border-neon-purple text-white font-extrabold' 
                : 'border-transparent text-gray-500 hover:text-gray-300'
            }`}
          >
            Membros da Guilda ({members.length})
          </button>
        </div>

        {/* CONTEÚDO DA ABA SELECIONADA */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Aba Feed */}
          {activeTab === 'feed' && (
            <div className="lg:col-span-8 space-y-6">
              
              {/* Só permite postar se for membro */}
              {community.is_member_by_user ? (
                <CreatePost 
                  onPostCreated={fetchAllData} 
                  defaultCommunityId={community.id} 
                />
              ) : (
                <div className="bg-gamer-card border border-gamer-muted rounded-xl p-4 text-center text-xs text-gray-500 italic">
                  Apenas membros alistados podem criar transmissões no quartel general da guilda.
                </div>
              )}

              {/* Listagem de Posts */}
              {posts.length === 0 ? (
                <div className="bg-gamer-card border border-gamer-muted rounded-xl p-8 text-center text-gray-500">
                  <Gamepad2 className="w-10 h-10 text-gray-600 mx-auto mb-2" />
                  <p className="text-sm font-semibold">Nenhum post publicado nesta guilda ainda.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {posts.map(post => (
                    <PostCard 
                      key={post.id} 
                      post={post}
                      onDelete={(id) => setPosts(prev => prev.filter(p => p.id !== id))}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Aba Membros / Gerenciamento de Cargos */}
          {activeTab === 'members' && (
            <div className="lg:col-span-12 space-y-4">
              
              <div className="bg-gamer-card border border-gamer-muted rounded-xl p-5 shadow-lg">
                <h3 className="font-display font-bold text-sm text-white mb-4">
                  Relação de Membros e Cargos
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {members.map(member => (
                    <div 
                      key={member.user_id} 
                      className="bg-gamer-dark border border-gamer-muted/60 rounded-xl p-4 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <Link to={`/profile/${member.username}`}>
                          <img 
                            src={member.avatar_url || '/uploads/default-avatar.png'} 
                            alt={member.username} 
                            className="w-10 h-10 rounded-full object-cover border border-gamer-muted"
                          />
                        </Link>
                        <div>
                          <Link to={`/profile/${member.username}`} className="font-display font-semibold text-sm hover:text-neon-purple text-white transition">
                            @{member.username}
                          </Link>
                          
                          {/* Crachá de Cargo */}
                          <div className="mt-1 flex items-center gap-1 font-mono text-[9px] uppercase tracking-wider font-bold">
                            {member.role === 'owner' ? (
                              <span className="text-neon-green-accent">👑 Fundador</span>
                            ) : member.role === 'moderator' ? (
                              <span className="text-neon-purple">⚔️ Moderador</span>
                            ) : (
                              <span className="text-gray-500">🛡️ Membro</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Painel do Dono para Configuração de Cargos */}
                      {isOwner && member.user_id !== user?.id && (
                        <div className="flex gap-1.5">
                          {member.role === 'member' ? (
                            <button
                              onClick={() => handleUpdateRole(member.user_id, 'moderator')}
                              className="bg-neon-purple/10 border border-neon-purple/30 text-neon-purple font-bold text-[10px] px-2 py-1.5 rounded hover:bg-neon-purple hover:text-white transition cursor-pointer"
                              title="Tornar Moderador"
                            >
                              Tornar Moderador
                            </button>
                          ) : (
                            <button
                              onClick={() => handleUpdateRole(member.user_id, 'member')}
                              className="bg-gamer-muted text-gray-400 font-bold text-[10px] px-2 py-1.5 rounded hover:bg-white hover:text-black transition cursor-pointer"
                              title="Rebaixar para Membro"
                            >
                              Tornar Membro
                            </button>
                          )}

                          <button
                            onClick={() => handleKickMember(member.user_id)}
                            className="bg-neon-magenta/10 border border-neon-magenta/30 text-neon-magenta font-bold text-[10px] px-2.5 py-1.5 rounded hover:bg-neon-magenta hover:text-white transition cursor-pointer"
                            title="Expulsar da Guilda"
                          >
                            Expulsar
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

              </div>

            </div>
          )}

          {/* Coluna Direita (Atalho de Informações) */}
          {activeTab === 'feed' && (
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-gamer-card border border-gamer-muted rounded-xl p-5 shadow-lg text-xs font-mono text-gray-400 space-y-3">
                <div className="flex justify-between pb-2 border-b border-gamer-muted/30">
                  <span>FUNDADOR</span>
                  <span className="text-neon-green-accent">@{community.owner?.username}</span>
                </div>
                <div className="flex justify-between pb-2 border-b border-gamer-muted/30">
                  <span>ID GUILDA</span>
                  <span>#{community.id}</span>
                </div>
                <div className="flex justify-between pb-2 border-b border-gamer-muted/30">
                  <span>JOGO</span>
                  <span className="text-white">{community.game_title}</span>
                </div>
                <div className="flex justify-between">
                  <span>FUNDAÇÃO</span>
                  <span>{new Date(community.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
};
export default CommunityDetail;
