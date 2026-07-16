import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Post, User } from '../types';
import { PostCard } from '../components/PostCard';
import { 
  Edit3, 
  Gamepad2, 
  Layers, 
  Monitor, 
  Plus, 
  Trash2, 
  Users, 
  UserX, 
  UserPlus, 
  Check,
  X,
  Camera,
  FolderHeart
} from 'lucide-react';

interface ProfileData {
  id: number;
  username: string;
  avatar_url: string;
  banner_url: string;
  bio: string | null;
  favorite_games: string[];
  platforms: string[];
  game_tags: string[];
  followers_count: number;
  following_count: number;
  is_following: boolean;
  is_own_profile: boolean;
}

export const Profile: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const { user: currentUser, updateUser } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);

  // Campos do formulário de edição
  const [editBio, setEditBio] = useState('');
  const [editGames, setEditGames] = useState<string[]>([]);
  const [newGameInput, setNewGameInput] = useState('');
  const [editPlatforms, setEditPlatforms] = useState<string[]>([]);
  const [editTags, setEditTags] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const availablePlatforms = ['PC', 'PlayStation', 'Xbox', 'Nintendo Switch', 'Mobile', 'Retro/VR'];

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/profile/${username}`);
      setProfile(res.data.profile);
      
      // Inicializar campos de edição
      const p = res.data.profile;
      setEditBio(p.bio || '');
      setEditGames(p.favorite_games || []);
      setEditPlatforms(p.platforms || []);
      setEditTags(p.game_tags || []);
      setAvatarPreview(p.avatar_url);
      setBannerPreview(p.banner_url);
      
      await fetchUserPosts(p.id);
    } catch (err) {
      console.error('Erro ao buscar perfil gamer:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserPosts = async (userId: number) => {
    setLoadingPosts(true);
    try {
      // Buscar posts do usuário através do feed geral filtrado ou criar endpoint (aqui filtramos na memória para simplificar e garantir 100% de estabilidade)
      const res = await api.get(`/posts/feed?limit=50`);
      const userPosts = res.data.posts.filter((p: Post) => p.user_id === userId);
      setPosts(userPosts);
    } catch (err) {
      console.error('Erro ao buscar posts do usuário:', err);
    } finally {
      setLoadingPosts(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [username]);

  const handleFollowToggle = async () => {
    if (!profile) return;

    try {
      if (profile.is_following) {
        await api.post(`/profile/unfollow/${profile.id}`);
        setProfile(prev => prev ? {
          ...prev,
          is_following: false,
          followers_count: Math.max(0, prev.followers_count - 1)
        } : null);
      } else {
        await api.post(`/profile/follow/${profile.id}`);
        setProfile(prev => prev ? {
          ...prev,
          is_following: true,
          followers_count: prev.followers_count + 1
        } : null);
      }
    } catch (err) {
      console.error('Erro ao alternar follow:', err);
    }
  };

  const handlePlatformCheck = (platform: string) => {
    if (editPlatforms.includes(platform)) {
      setEditPlatforms(prev => prev.filter(p => p !== platform));
    } else {
      setEditPlatforms(prev => [...prev, platform]);
    }
  };

  const handleAddGame = () => {
    if (newGameInput.trim() && !editGames.includes(newGameInput.trim())) {
      setEditGames(prev => [...prev, newGameInput.trim()]);
      setNewGameInput('');
    }
  };

  const handleRemoveGame = (gameToRemove: string) => {
    setEditGames(prev => prev.filter(g => g !== gameToRemove));
  };

  const handleAddTag = () => {
    if (newTagInput.trim() && !editTags.includes(newTagInput.trim())) {
      setEditTags(prev => [...prev, newTagInput.trim()]);
      setNewTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setEditTags(prev => prev.filter(t => t !== tagToRemove));
  };

  const handleAvatarFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleBannerFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setBannerFile(file);
      setBannerPreview(URL.createObjectURL(file));
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const formData = new FormData();
      formData.append('bio', editBio);
      formData.append('favorite_games', JSON.stringify(editGames));
      formData.append('platforms', JSON.stringify(editPlatforms));
      formData.append('game_tags', JSON.stringify(editTags));

      if (avatarFile) {
        formData.append('avatar', avatarFile);
      }
      if (bannerFile) {
        formData.append('banner', bannerFile);
      }

      const res = await api.put('/profile/update', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      // Atualizar dados de autenticação globais
      updateUser(res.data.user);
      
      // Fechar e re-buscar
      setShowEditModal(false);
      await fetchProfile();
    } catch (err) {
      console.error('Erro ao atualizar perfil:', err);
      alert('Erro ao atualizar o perfil gamer.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-500 font-mono">
        <div className="w-8 h-8 rounded-full border-2 border-t-neon-purple border-gamer-muted animate-spin mb-4" />
        <p>CARREGANDO DOSSIÊ GAMER...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center text-gray-500">
        <p className="font-display font-bold text-lg">Perfil Gamer não encontrado.</p>
        <p className="text-xs text-gray-600 mt-2">Esse usuário pode ter mudado de guilda ou a URL está incorreta.</p>
        <Link to="/" className="text-neon-purple font-mono text-xs hover:underline mt-4 inline-block">Voltar para a arena</Link>
      </div>
    );
  }

  return (
    <div className="font-sans max-w-7xl mx-auto pb-12 select-none">
      
      {/* 1. SEÇÃO DE BANNER E AVATAR */}
      <div className="relative h-48 md:h-72 w-full bg-gamer-card border-b border-gamer-muted overflow-hidden">
        <img 
          src={profile.banner_url || '/uploads/default-banner.png'} 
          alt="Banner Gamer" 
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-gamer-dark/80 via-transparent to-transparent" />
      </div>

      <div className="max-w-6xl mx-auto px-4 relative -mt-16 md:-mt-24 z-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          
          {/* Avatar com moldura neon */}
          <div className="relative">
            <img 
              src={profile.avatar_url || '/uploads/default-avatar.png'} 
              alt={profile.username} 
              className="w-28 h-28 md:w-40 md:h-40 rounded-full object-cover border-4 border-gamer-dark shadow-2xl bg-gamer-card ring-2 ring-neon-purple"
              referrerPolicy="no-referrer"
            />
            {profile.is_own_profile && (
              <button 
                onClick={() => setShowEditModal(true)}
                className="absolute bottom-1 right-1 bg-neon-purple hover:bg-neon-purple-hover p-2 rounded-full text-white cursor-pointer shadow-lg hover:scale-105 transition-all"
                title="Editar Perfil"
              >
                <Camera className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Ações de Follow ou Edit */}
          <div className="flex gap-3 pb-2 flex-wrap">
            {profile.is_own_profile ? (
              <button
                onClick={() => setShowEditModal(true)}
                className="bg-gamer-muted border border-gamer-muted hover:border-neon-purple text-white font-semibold text-xs px-5 py-3 rounded-xl flex items-center gap-2 transition-all cursor-pointer"
              >
                <Edit3 className="w-4 h-4 text-neon-purple" />
                <span>Configurar Perfil Gamer</span>
              </button>
            ) : (
              <>
                <button
                  onClick={handleFollowToggle}
                  className={`font-semibold text-xs px-5 py-3 rounded-xl flex items-center gap-2 transition-all cursor-pointer ${
                    profile.is_following
                      ? 'bg-neon-magenta/10 border border-neon-magenta text-neon-magenta hover:bg-neon-magenta/20'
                      : 'bg-neon-purple hover:bg-neon-purple-hover text-white shadow-lg shadow-neon-purple/20'
                  }`}
                >
                  {profile.is_following ? (
                    <>
                      <UserX className="w-4 h-4" />
                      <span>Deixar de Seguir</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      <span>Seguir Gamer</span>
                    </>
                  )}
                </button>
                
                <Link
                  to={`/chat?other=${profile.id}`}
                  className="bg-gamer-card border border-gamer-muted hover:border-neon-green-accent text-gray-200 font-semibold text-xs px-5 py-3 rounded-xl flex items-center gap-2 transition-all"
                >
                  <span>Mandar Mensagem</span>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Informações Textuais Básicas */}
        <div className="mt-4 md:mt-6">
          <h2 className="font-display font-extrabold text-3xl text-white">@{profile.username}</h2>
          
          {/* Bio Gamer */}
          {profile.bio ? (
            <p className="text-gray-300 text-sm mt-3 max-w-2xl leading-relaxed whitespace-pre-wrap">{profile.bio}</p>
          ) : (
            <p className="text-gray-500 text-xs mt-3 italic">"Sem bio descrita neste dossiê gamer."</p>
          )}

          {/* Seguidores / Seguindo */}
          <div className="flex gap-4 mt-4 font-mono text-xs text-gray-400">
            <div>
              <strong className="text-white font-bold">{profile.following_count}</strong> Seguindo
            </div>
            <div>
              <strong className="text-white font-bold">{profile.followers_count}</strong> Seguidores
            </div>
          </div>
        </div>

        {/* 2. VITRINE DE JOGOS, PLATAFORMAS E ESTILO */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-8">
          
          {/* Informações Adicionais Esquerda (Vitrine) */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Plataformas */}
            <div className="bg-gamer-card border border-gamer-muted rounded-xl p-5 shadow-lg">
              <h3 className="font-display font-bold text-sm text-white mb-4 flex items-center gap-2">
                <Monitor className="w-4 h-4 text-neon-purple" /> Estação de Batalha (Plataformas)
              </h3>
              {profile.platforms && profile.platforms.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {profile.platforms.map(plat => (
                    <span key={plat} className="bg-gamer-dark border border-gamer-muted text-gray-300 text-xs px-3 py-1.5 rounded-lg font-medium">
                      🎮 {plat}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic">Nenhuma plataforma vinculada ao setup.</p>
              )}
            </div>

            {/* Estilo Gamer / Tags */}
            <div className="bg-gamer-card border border-gamer-muted rounded-xl p-5 shadow-lg">
              <h3 className="font-display font-bold text-sm text-white mb-4 flex items-center gap-2">
                <Layers className="w-4 h-4 text-neon-magenta" /> Estilos Favoritos
              </h3>
              {profile.game_tags && profile.game_tags.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {profile.game_tags.map(tag => (
                    <span key={tag} className="bg-neon-magenta/10 border border-neon-magenta/20 text-neon-magenta text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-md font-mono">
                      #{tag}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic">Nenhum estilo ou tag gamer cadastrado.</p>
              )}
            </div>

            {/* Vitrine de Jogos Favoritos */}
            <div className="bg-gamer-card border border-gamer-muted rounded-xl p-5 shadow-lg">
              <h3 className="font-display font-bold text-sm text-white mb-4 flex items-center gap-2">
                <FolderHeart className="w-4 h-4 text-neon-green-accent" /> Vitrine de Jogos Favoritos
              </h3>
              {profile.favorite_games && profile.favorite_games.length > 0 ? (
                <div className="space-y-3">
                  {profile.favorite_games.map((game, idx) => (
                    <div key={game} className="flex items-center gap-3 bg-gamer-dark/40 border border-gamer-muted/60 p-2.5 rounded-lg">
                      <div className="w-6 h-6 rounded-full bg-neon-purple/20 text-neon-purple flex items-center justify-center font-mono text-xs font-bold shrink-0">
                        {idx + 1}
                      </div>
                      <span className="text-xs font-semibold text-gray-200 break-all">{game}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic">Nenhum jogo na estante de favoritos.</p>
              )}
            </div>

          </div>

          {/* Feed de Posts do Usuário Direita */}
          <div className="lg:col-span-8">
            <h3 className="font-display font-extrabold text-xl text-white mb-5 border-b border-gamer-muted/50 pb-2">
              Histórico de Gameplay (Postagens)
            </h3>

            {loadingPosts ? (
              <p className="text-xs text-gray-500 italic font-mono uppercase">Consultando posts na guilda...</p>
            ) : posts.length === 0 ? (
              <div className="bg-gamer-card border border-gamer-muted rounded-xl p-8 text-center text-gray-500">
                <Gamepad2 className="w-10 h-10 text-gray-600 mx-auto mb-2" />
                <p className="text-sm font-semibold">Esse gamer ainda não fez nenhuma transmissão por texto.</p>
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

        </div>
      </div>

      {/* 3. MODAL DE CONFIGURAÇÃO DE PERFIL */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-gamer-card border border-neon-purple/40 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 relative my-8">
            
            <h3 className="font-display font-bold text-xl text-white mb-4 border-b border-gamer-muted pb-3 flex items-center justify-between">
              <span>Configurações do Perfil Gamer</span>
              <button 
                onClick={() => setShowEditModal(false)}
                className="text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </h3>

            <form onSubmit={handleSaveProfile} className="space-y-6">
              
              {/* Fotos Banner/Avatar */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Avatar */}
                <div className="bg-gamer-dark border border-gamer-muted rounded-xl p-4 flex flex-col items-center text-center">
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-mono">Foto de Avatar</span>
                  <img 
                    src={avatarPreview || '/uploads/default-avatar.png'} 
                    alt="Avatar Preview" 
                    className="w-20 h-20 rounded-full object-cover border-2 border-neon-purple mb-3"
                  />
                  <input 
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarFileSelect}
                    className="hidden"
                    id="edit-avatar-upload"
                  />
                  <label 
                    htmlFor="edit-avatar-upload"
                    className="bg-gamer-muted hover:border-neon-purple border border-transparent text-white text-[11px] font-semibold px-3 py-1.5 rounded-lg cursor-pointer transition"
                  >
                    Selecionar Avatar
                  </label>
                </div>

                {/* Banner */}
                <div className="bg-gamer-dark border border-gamer-muted rounded-xl p-4 flex flex-col items-center text-center">
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-mono">Foto de Banner</span>
                  <div className="w-full h-12 bg-gamer-card rounded border border-gamer-muted overflow-hidden mb-3">
                    {bannerPreview && <img src={bannerPreview} alt="Banner Preview" className="w-full h-full object-cover" />}
                  </div>
                  <input 
                    type="file"
                    accept="image/*"
                    onChange={handleBannerFileSelect}
                    className="hidden"
                    id="edit-banner-upload"
                  />
                  <label 
                    htmlFor="edit-banner-upload"
                    className="bg-gamer-muted hover:border-neon-purple border border-transparent text-white text-[11px] font-semibold px-3 py-1.5 rounded-lg cursor-pointer transition"
                  >
                    Selecionar Banner
                  </label>
                </div>
              </div>

              {/* Bio */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-mono">Bio Gamer (Apresentação)</label>
                <textarea
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder="Escreva sobre suas conquistas, guilda atual, elo ou o que você mais joga..."
                  className="w-full bg-gamer-dark border border-gamer-muted rounded-xl p-3 text-sm focus:outline-none focus:border-neon-purple min-h-[90px] text-gray-200"
                />
              </div>

              {/* Plataformas (Multi-select) */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-mono">Setup e Plataformas</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {availablePlatforms.map(plat => {
                    const isChecked = editPlatforms.includes(plat);
                    return (
                      <button
                        type="button"
                        key={plat}
                        onClick={() => handlePlatformCheck(plat)}
                        className={`text-left p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all cursor-pointer ${
                          isChecked 
                            ? 'bg-neon-purple/20 border-neon-purple text-white' 
                            : 'bg-gamer-dark border-gamer-muted text-gray-400 hover:border-gamer-muted/80'
                        }`}
                      >
                        <span>{plat}</span>
                        {isChecked && <Check className="w-3.5 h-3.5 text-neon-purple" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tags de Estilos */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-mono">Estilos de Jogo (Ex: FPS, RPG, MOBA)</label>
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    placeholder="Nova tag de estilo..."
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    className="bg-gamer-dark border border-gamer-muted text-sm rounded-lg px-3 py-2 flex-grow focus:outline-none focus:border-neon-purple"
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="bg-neon-magenta hover:bg-neon-magenta/90 text-white text-xs font-bold px-4 rounded-lg cursor-pointer"
                  >
                    Adicionar
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {editTags.map(tag => (
                    <span key={tag} className="inline-flex items-center gap-1.5 bg-gamer-dark border border-gamer-muted text-xs font-bold px-2.5 py-1 rounded-lg">
                      <span>#{tag}</span>
                      <button type="button" onClick={() => handleRemoveTag(tag)} className="text-gray-500 hover:text-neon-magenta cursor-pointer">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Jogos Favoritos (Array) */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-mono">Jogos Favoritos (Até 5 recomendados)</label>
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    placeholder="Nome do jogo..."
                    value={newGameInput}
                    onChange={(e) => setNewGameInput(e.target.value)}
                    className="bg-gamer-dark border border-gamer-muted text-sm rounded-lg px-3 py-2 flex-grow focus:outline-none focus:border-neon-purple"
                  />
                  <button
                    type="button"
                    onClick={handleAddGame}
                    className="bg-neon-green-accent hover:bg-neon-green-accent/90 text-black text-xs font-bold px-4 rounded-lg cursor-pointer"
                  >
                    Adicionar
                  </button>
                </div>
                <div className="space-y-2">
                  {editGames.map((game, idx) => (
                    <div key={game} className="flex items-center justify-between bg-gamer-dark border border-gamer-muted p-2 rounded-lg text-xs">
                      <span className="font-semibold">{idx + 1}. {game}</span>
                      <button type="button" onClick={() => handleRemoveGame(game)} className="text-gray-500 hover:text-neon-magenta cursor-pointer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Botões do Formulário */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gamer-muted">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2.5 text-sm text-gray-400 hover:text-white transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-neon-purple hover:bg-neon-purple-hover text-white font-bold text-sm px-5 py-2.5 rounded-xl transition cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Gravando Setup...' : 'Salvar Alterações'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
};
export default Profile;
