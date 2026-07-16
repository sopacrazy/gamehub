import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getSocket } from '../services/socket';
import api from '../services/api';
import { 
  Home, 
  Users, 
  MessageSquare, 
  Bell, 
  Search, 
  User, 
  LogOut, 
  Gamepad2,
  Menu,
  X
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [unreadChats, setUnreadChats] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Carregar contadores iniciais
  useEffect(() => {
    if (!user) return;

    const fetchCounts = async () => {
      try {
        const notifRes = await api.get('/notifications/unread-count');
        setUnreadNotifs(notifRes.data.count);

        const chatRes = await api.get('/chat/sessions');
        const totalUnreadChats = chatRes.data.chats.reduce((acc: number, c: any) => acc + c.unread_count, 0);
        setUnreadChats(totalUnreadChats);
      } catch (err) {
        console.error('Erro ao buscar contadores da navbar:', err);
      }
    };

    fetchCounts();

    // Escutar eventos Socket para atualizar contadores em tempo real
    const socket = getSocket();
    if (socket) {
      socket.on('notification_received', () => {
        setUnreadNotifs(prev => prev + 1);
      });
      socket.on('chat_notification', () => {
        setUnreadChats(prev => prev + 1);
      });
    }

    return () => {
      const socket = getSocket();
      if (socket) {
        socket.off('notification_received');
        socket.off('chat_notification');
      }
    };
  }, [user]);

  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path: string) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  const navItems = [
    { label: 'Feed', path: '/', icon: Home },
    { label: 'Comunidades', path: '/communities', icon: Users },
    { 
      label: 'Chat', 
      path: '/chat', 
      icon: MessageSquare, 
      badge: unreadChats 
    },
    { 
      label: 'Notificações', 
      path: '/notifications', 
      icon: Bell, 
      badge: unreadNotifs 
    },
    { label: 'Buscar', path: '/search', icon: Search },
    { label: 'Perfil', path: `/profile/${user.username}`, icon: User }
  ];

  return (
    <>
      {/* Navbar Superior (Desktop e Base Mobile) */}
      <nav className="sticky top-0 z-50 bg-gamer-card border-b border-gamer-muted px-4 py-3 select-none">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2" id="nav-logo">
            <Gamepad2 className="w-8 h-8 text-neon-purple animate-pulse" />
            <span className="font-display font-bold text-2xl tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-neon-purple to-neon-green-accent">
              GAME<span className="text-white">HUB</span>
            </span>
          </Link>

          {/* Links Desktop */}
          <div className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  id={`nav-link-${item.label.toLowerCase()}`}
                  className={`relative flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200 ${
                    active 
                      ? 'bg-gamer-muted text-neon-green-accent border-b-2 border-neon-purple' 
                      : 'text-gray-400 hover:text-white hover:bg-gamer-muted/50'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-neon-green-accent' : ''}`} />
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 ? (
                    <span className="absolute -top-1 -right-1 bg-neon-magenta text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full animate-bounce">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}

            <button
              onClick={handleLogout}
              id="nav-logout-btn"
              className="flex items-center gap-2 px-4 py-2 ml-4 rounded-lg font-medium text-sm text-gray-400 hover:text-neon-magenta hover:bg-gamer-muted/40 transition-all duration-200 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sair</span>
            </button>
          </div>

          {/* Avatar Usuário no Canto (Desktop) */}
          <div className="hidden md:flex items-center gap-3">
            <Link to={`/profile/${user.username}`} className="flex items-center gap-2">
              <img 
                src={user.avatar_url || '/uploads/default-avatar.png'} 
                alt={user.username} 
                className="w-8 h-8 rounded-full border border-neon-purple object-cover"
                referrerPolicy="no-referrer"
              />
              <span className="text-sm font-medium hover:text-neon-purple transition-all duration-200">
                @{user.username}
              </span>
            </Link>
          </div>

          {/* Botão Menu Mobile */}
          <button 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden text-gray-300 hover:text-white"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </nav>

      {/* Menu Lateral Mobile */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 top-[53px] z-40 bg-gamer-dark/95 backdrop-blur-md flex flex-col justify-between py-6 px-4">
          <div className="flex flex-col gap-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between p-4 rounded-xl transition-all duration-200 ${
                    active 
                      ? 'bg-gamer-card border-l-4 border-neon-purple text-neon-green-accent font-bold' 
                      : 'text-gray-300 hover:bg-gamer-card/50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && item.badge > 0 ? (
                    <span className="bg-neon-magenta text-white text-xs font-bold px-2 py-0.5 rounded-full">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>

          <div className="border-t border-gamer-muted pt-6 flex flex-col gap-4">
            <div className="flex items-center gap-3 px-2">
              <img 
                src={user.avatar_url || '/uploads/default-avatar.png'} 
                alt={user.username} 
                className="w-10 h-10 rounded-full border border-neon-purple object-cover"
                referrerPolicy="no-referrer"
              />
              <div>
                <p className="font-medium text-white">@{user.username}</p>
                <Link 
                  to={`/profile/${user.username}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-xs text-neon-purple"
                >
                  Ver Perfil Gamer
                </Link>
              </div>
            </div>

            <button
              onClick={() => {
                setMobileMenuOpen(false);
                handleLogout();
              }}
              className="flex items-center justify-center gap-2 w-full p-4 rounded-xl bg-neon-magenta/10 hover:bg-neon-magenta/20 text-neon-magenta font-semibold transition-all duration-200 cursor-pointer"
            >
              <LogOut className="w-5 h-5" />
              <span>Sair da Conta</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
export default Navbar;
