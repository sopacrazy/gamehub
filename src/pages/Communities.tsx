import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Community } from '../types';
import { Users, Plus, Shield, Search, X, Users2 } from 'lucide-react';

export const Communities: React.FC = () => {
  const { user } = useAuth();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [joinedCommunities, setJoinedCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Criação de comunidade
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [gameTitle, setGameTitle] = useState('');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchCommunities = async () => {
    setLoading(true);
    try {
      const allRes = await api.get(`/communities/search?q=${searchQuery}`);
      setCommunities(allRes.data.communities);

      if (user) {
        const joinedRes = await api.get('/communities/user');
        setJoinedCommunities(joinedRes.data.communities);
      }
    } catch (err) {
      console.error('Erro ao carregar guildas:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCommunities();
  }, [searchQuery]);

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
    }
  };

  const handleBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setBannerFile(file);
      setBannerPreview(URL.createObjectURL(file));
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !description || !gameTitle) return;

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('description', description);
      formData.append('game_title', gameTitle);

      if (logoFile) {
        formData.append('logo', logoFile);
      }
      if (bannerFile) {
        formData.append('banner', bannerFile);
      }

      await api.post('/communities/create', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      // Reset
      setName('');
      setDescription('');
      setGameTitle('');
      setLogoFile(null);
      setLogoPreview(null);
      setBannerFile(null);
      setBannerPreview(null);
      setShowCreateModal(false);
      
      alert('Sua guilda foi criada com sucesso! Você é o dono fundador.');
      await fetchCommunities();
    } catch (err: any) {
      console.error('Erro ao criar comunidade:', err);
      alert(err.response?.data?.error || 'Erro ao fundar nova guilda.');
    } finally {
      setSaving(false);
    }
  };

  const handleJoinToggle = async (comm: Community) => {
    try {
      if (comm.is_member_by_user) {
        await api.post(`/communities/${comm.id}/leave`);
        alert(`Você saiu da guilda ${comm.name}.`);
      } else {
        await api.post(`/communities/${comm.id}/join`);
        alert(`Bem-vindo à guilda ${comm.name}!`);
      }
      await fetchCommunities();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erro ao alterar sua filiação à guilda.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 font-sans select-none">
      
      {/* Topo / Título */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gamer-muted pb-4 mb-6">
        <div>
          <h1 className="font-display font-extrabold text-3xl text-white flex items-center gap-2">
            <Users className="w-8 h-8 text-neon-purple" /> Guildas & Comunidades
          </h1>
          <p className="text-xs text-gray-400 mt-1">Conecte-se com jogadores focados nos seus games prediletos.</p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-neon-purple hover:bg-neon-purple-hover text-white font-semibold text-xs px-5 py-3 rounded-xl flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-neon-purple/20 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Fundar Nova Guilda</span>
        </button>
      </div>

      {/* Barra de Busca de Comunidades */}
      <div className="relative max-w-lg mb-6">
        <input 
          type="text"
          placeholder="Buscar guildas por nome do jogo ou título..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-gamer-card border border-gamer-muted rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-neon-purple text-gray-200 transition-all"
        />
        <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
      </div>

      {/* Minhas Comunidades (Apenas se o usuário estiver logado e participar de alguma) */}
      {joinedCommunities.length > 0 && !searchQuery && (
        <div className="mb-8">
          <h3 className="font-display font-bold text-sm text-neon-green-accent uppercase tracking-wider mb-4 flex items-center gap-2 font-mono">
            🛡️ Minhas Guildas Ativas
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {joinedCommunities.map(comm => (
              <div 
                key={comm.id} 
                className="bg-gamer-card border border-neon-purple/30 rounded-xl overflow-hidden shadow-lg hover:border-neon-purple/50 transition duration-300 flex flex-col justify-between"
              >
                {/* Banner de fundo */}
                <div className="relative h-24 bg-gamer-muted">
                  <img src={comm.banner_url || '/uploads/default-community-banner.png'} alt={comm.name} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40" />
                  <div className="absolute bottom-2 left-3 flex items-center gap-2">
                    <img src={comm.logo_url || '/uploads/default-community.png'} alt="Logo" className="w-10 h-10 rounded-lg object-cover border-2 border-gamer-card" />
                    <div>
                      <h4 className="font-display font-bold text-white text-sm leading-tight drop-shadow-md">{comm.name}</h4>
                      <p className="text-[10px] text-gray-300 font-mono drop-shadow">{comm.game_title}</p>
                    </div>
                  </div>
                </div>

                <div className="p-4 flex-grow flex flex-col justify-between">
                  <p className="text-gray-400 text-xs line-clamp-2 leading-relaxed mb-4">{comm.description}</p>
                  
                  <div className="flex items-center justify-between border-t border-gamer-muted/30 pt-3 text-[11px] font-mono text-gray-500">
                    <span className="flex items-center gap-1">
                      <Users2 className="w-3.5 h-3.5" />
                      <span>{comm.members_count} Membros</span>
                    </span>

                    <Link 
                      to={`/communities/${comm.id}`}
                      className="bg-gamer-muted hover:bg-neon-purple hover:text-white px-3 py-1.5 rounded text-xs font-semibold text-gray-300 transition"
                    >
                      Entrar no QG
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Grid Geral de Comunidades */}
      <div>
        <h3 className="font-display font-bold text-sm text-neon-purple uppercase tracking-wider mb-4 flex items-center gap-2 font-mono">
          🌍 Todas as Guildas Disponíveis
        </h3>

        {loading ? (
          <p className="text-xs text-gray-500 italic font-mono uppercase">Carregando guildas...</p>
        ) : communities.length === 0 ? (
          <div className="bg-gamer-card border border-gamer-muted rounded-xl p-8 text-center text-gray-500">
            <Users className="w-12 h-12 text-gray-600 mx-auto mb-3" />
            <p className="text-sm font-semibold">Nenhuma guilda encontrada.</p>
            <p className="text-xs text-gray-600 mt-1">Crie a sua própria guilda de eSports clicando no botão acima!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {communities.map(comm => (
              <div 
                key={comm.id} 
                className="bg-gamer-card border border-gamer-muted rounded-xl overflow-hidden shadow-lg hover:border-neon-purple/40 transition duration-300 flex flex-col justify-between"
              >
                {/* Banner */}
                <div className="relative h-24 bg-gamer-muted">
                  <img src={comm.banner_url || '/uploads/default-community-banner.png'} alt={comm.name} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40" />
                  <div className="absolute bottom-2 left-3 flex items-center gap-2">
                    <img src={comm.logo_url || '/uploads/default-community.png'} alt="Logo" className="w-10 h-10 rounded-lg object-cover border-2 border-gamer-card" />
                    <div>
                      <h4 className="font-display font-bold text-white text-sm leading-tight drop-shadow-md">{comm.name}</h4>
                      <p className="text-[10px] text-gray-300 font-mono drop-shadow">{comm.game_title}</p>
                    </div>
                  </div>
                </div>

                <div className="p-4 flex-grow flex flex-col justify-between">
                  <p className="text-gray-400 text-xs line-clamp-2 leading-relaxed mb-4">{comm.description}</p>
                  
                  <div className="flex items-center justify-between border-t border-gamer-muted/30 pt-3 text-[11px] font-mono text-gray-500">
                    <span className="flex items-center gap-1">
                      <Users2 className="w-3.5 h-3.5" />
                      <span>{comm.members_count} Membros</span>
                    </span>

                    <div className="flex gap-2">
                      <button 
                        onClick={() => handleJoinToggle(comm)}
                        className={`px-3 py-1.5 rounded text-xs font-semibold transition cursor-pointer ${
                          comm.is_member_by_user 
                            ? 'bg-neon-magenta/10 border border-neon-magenta/30 text-neon-magenta hover:bg-neon-magenta/20' 
                            : 'bg-neon-purple text-white hover:bg-neon-purple-hover'
                        }`}
                      >
                        {comm.is_member_by_user ? 'Sair' : 'Participar'}
                      </button>
                      <Link 
                        to={`/communities/${comm.id}`}
                        className="bg-gamer-muted hover:bg-gamer-muted/80 text-white px-3 py-1.5 rounded text-xs font-semibold transition"
                      >
                        Ver QG
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL DE CRIAÇÃO DE COMUNIDADE */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-gamer-card border border-neon-purple/40 rounded-2xl w-full max-w-lg p-6 relative my-8">
            <h3 className="font-display font-bold text-xl text-white mb-4 border-b border-gamer-muted pb-3 flex items-center justify-between">
              <span>Fundar Nova Guilda / Comunidade</span>
              <button 
                onClick={() => setShowCreateModal(false)}
                className="text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </h3>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5 font-mono">Nome da Guilda</label>
                <input 
                  type="text"
                  placeholder="Ex: League of Legends Brasil"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-gamer-dark border border-gamer-muted rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-neon-purple text-gray-200 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5 font-mono">Jogo Principal</label>
                <input 
                  type="text"
                  placeholder="Ex: League of Legends"
                  required
                  value={gameTitle}
                  onChange={(e) => setGameTitle(e.target.value)}
                  className="w-full bg-gamer-dark border border-gamer-muted rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-neon-purple text-gray-200 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5 font-mono">Descrição / Manifesto</label>
                <textarea
                  placeholder="Escreva sobre o propósito da guilda, elos aceitos, regras internas e o que jogam..."
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-gamer-dark border border-gamer-muted rounded-xl p-3 text-sm focus:outline-none focus:border-neon-purple min-h-[90px] text-gray-200"
                />
              </div>

              {/* Uploads de Imagem */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5 font-mono">Escudo / Logo</label>
                  <input 
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
                    id="logo-upload"
                    className="hidden"
                  />
                  <label 
                    htmlFor="logo-upload"
                    className="w-full bg-gamer-dark border border-gamer-muted hover:border-neon-purple p-3 rounded-xl block text-center text-xs text-gray-400 cursor-pointer font-semibold transition"
                  >
                    {logoPreview ? '✓ Selecionado' : 'Carregar Escudo'}
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5 font-mono">Banner</label>
                  <input 
                    type="file"
                    accept="image/*"
                    onChange={handleBannerChange}
                    id="banner-upload"
                    className="hidden"
                  />
                  <label 
                    htmlFor="banner-upload"
                    className="w-full bg-gamer-dark border border-gamer-muted hover:border-neon-purple p-3 rounded-xl block text-center text-xs text-gray-400 cursor-pointer font-semibold transition"
                  >
                    {bannerPreview ? '✓ Selecionado' : 'Carregar Banner'}
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gamer-muted">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 text-sm text-gray-400 hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-neon-purple hover:bg-neon-purple-hover text-white font-bold text-sm px-5 py-2.5 rounded-xl transition cursor-pointer"
                >
                  {saving ? 'Gravando Guilda...' : 'Fundar Guilda'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};
export default Communities;
