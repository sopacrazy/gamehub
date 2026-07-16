import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { User, Community } from '../types';
import { Search as SearchIcon, User as UserIcon, Users, ArrowRight } from 'lucide-react';

export const Search: React.FC = () => {
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);

    try {
      // Buscar usuários
      const userRes = await api.get(`/profile/search?q=${query}`);
      setUsers(userRes.data.users);

      // Buscar comunidades
      const commRes = await api.get(`/communities/search?q=${query}`);
      setCommunities(commRes.data.communities);
    } catch (err) {
      console.error('Erro ao pesquisar:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      if (query.trim()) {
        handleSearch();
      } else {
        setUsers([]);
        setCommunities([]);
      }
    }, 400);

    return () => clearTimeout(delayDebounce);
  }, [query]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 font-sans select-none">
      
      {/* Campo de Busca */}
      <div className="bg-gamer-card border border-gamer-muted rounded-2xl p-6 shadow-xl mb-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-neon-purple to-neon-green-accent" />
        
        <h1 className="font-display font-extrabold text-2xl text-white mb-2">Localizador da Guilda</h1>
        <p className="text-xs text-gray-400 mb-6">Localize outros gamers profissionais ou novos grupos para jogar.</p>

        <div className="relative max-w-2xl">
          <input 
            type="text"
            placeholder="Digite o apelido de um gamer, nome de guilda ou jogo principal..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-gamer-dark border border-gamer-muted rounded-xl pl-12 pr-4 py-3 text-sm focus:outline-none focus:border-neon-purple text-gray-200 transition-all font-medium"
          />
          <SearchIcon className="absolute left-4 top-4 w-5 h-5 text-gray-500" />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500 font-mono text-xs uppercase animate-pulse">
          Vasculhando banco de dados da guilda...
        </div>
      ) : !query.trim() ? (
        <div className="text-center py-12 text-gray-500">
          <SearchIcon className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-sm font-semibold">Pronto para buscar.</p>
          <p className="text-xs text-gray-600 mt-1">Busque "faker", "geralt", "lara", "chief" ou "League" para testar!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Coluna 1: Gamers Encontrados */}
          <div>
            <h3 className="font-display font-bold text-sm text-neon-green-accent uppercase tracking-wider mb-4 flex items-center gap-2 font-mono border-b border-gamer-muted/40 pb-2">
              <UserIcon className="w-4 h-4 text-neon-green-accent" /> Gamers Encontrados ({users.length})
            </h3>

            {users.length === 0 ? (
              <p className="text-xs text-gray-500 italic py-4">Nenhum gamer correspondente encontrado.</p>
            ) : (
              <div className="space-y-3">
                {users.map(u => (
                  <div 
                    key={u.id}
                    className="bg-gamer-card border border-gamer-muted rounded-xl p-4 flex items-center justify-between hover:border-neon-purple/40 transition duration-300"
                  >
                    <div className="flex items-center gap-3">
                      <img 
                        src={u.avatar_url || '/uploads/default-avatar.png'} 
                        alt={u.username} 
                        className="w-12 h-12 rounded-full object-cover border border-gamer-muted"
                      />
                      <div>
                        <h4 className="font-display font-bold text-sm text-white">@{u.username}</h4>
                        <p className="text-[11px] text-gray-400 mt-0.5 max-w-[200px] sm:max-w-sm truncate">{u.bio || 'Sem bio cadastrada.'}</p>
                      </div>
                    </div>

                    <Link 
                      to={`/profile/${u.username}`}
                      className="bg-gamer-muted hover:bg-neon-purple text-gray-300 hover:text-white p-2 rounded-lg transition"
                      title="Ver Perfil"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Coluna 2: Guildas Encontradas */}
          <div>
            <h3 className="font-display font-bold text-sm text-neon-purple uppercase tracking-wider mb-4 flex items-center gap-2 font-mono border-b border-gamer-muted/40 pb-2">
              <Users className="w-4 h-4 text-neon-purple" /> Guildas & Comunidades ({communities.length})
            </h3>

            {communities.length === 0 ? (
              <p className="text-xs text-gray-500 italic py-4">Nenhuma guilda correspondente encontrada.</p>
            ) : (
              <div className="space-y-3">
                {communities.map(comm => (
                  <div 
                    key={comm.id}
                    className="bg-gamer-card border border-gamer-muted rounded-xl p-4 flex items-center justify-between hover:border-neon-purple/40 transition duration-300"
                  >
                    <div className="flex items-center gap-3">
                      <img 
                        src={comm.logo_url || '/uploads/default-community.png'} 
                        alt={comm.name} 
                        className="w-12 h-12 rounded-lg object-cover border border-gamer-muted"
                      />
                      <div>
                        <h4 className="font-display font-bold text-sm text-white">{comm.name}</h4>
                        <p className="text-[10px] text-neon-purple mt-0.5 font-mono uppercase font-bold">{comm.game_title}</p>
                      </div>
                    </div>

                    <Link 
                      to={`/communities/${comm.id}`}
                      className="bg-gamer-muted hover:bg-neon-purple text-gray-300 hover:text-white p-2 rounded-lg transition"
                      title="Ver Guilda"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      )}

    </div>
  );
};
export default Search;
