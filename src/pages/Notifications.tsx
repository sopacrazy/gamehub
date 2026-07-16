import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getSocket } from '../services/socket';
import api from '../services/api';
import { Notification } from '../types';
import { Bell, Heart, MessageSquare, UserPlus, Eye, AlertCircle } from 'lucide-react';

export const Notifications: React.FC = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications);
      
      // Marcar todas como lidas após carregar
      await api.put('/notifications/mark-read');
    } catch (err) {
      console.error('Erro ao buscar notificações:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    
    fetchNotifications();

    // Escutar novas notificações em tempo real
    const socket = getSocket();
    if (socket) {
      socket.on('notification_received', (newNotif: Notification) => {
        setNotifications(prev => [newNotif, ...prev]);
        // Marcar lido imediatamente
        api.put('/notifications/mark-read');
      });
    }

    return () => {
      const socket = getSocket();
      if (socket) {
        socket.off('notification_received');
      }
    };
  }, [user]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-500 font-mono">
        <div className="w-8 h-8 rounded-full border-2 border-t-neon-purple border-gamer-muted animate-spin mb-4" />
        <p>SINKRONIZANDO ALERTAS DO RADAR...</p>
      </div>
    );
  }

  const getNotifIcon = (type: string) => {
    switch (type) {
      case 'like':
        return <Heart className="w-5 h-5 text-neon-magenta fill-neon-magenta" />;
      case 'comment':
        return <MessageSquare className="w-5 h-5 text-neon-purple" />;
      case 'follow':
        return <UserPlus className="w-5 h-5 text-neon-green-accent" />;
      default:
        return <Bell className="w-5 h-5 text-gray-400" />;
    }
  };

  const getNotifText = (notif: Notification) => {
    const senderName = notif.sender ? `@${notif.sender.username}` : 'Um gamer';
    switch (notif.type) {
      case 'like':
        return (
          <span>
            <strong className="text-white hover:underline">{senderName}</strong> curtiu a sua jogada/postagem.
          </span>
        );
      case 'comment':
        return (
          <span>
            <strong className="text-white hover:underline">{senderName}</strong> comentou na sua postagem.
          </span>
        );
      case 'follow':
        return (
          <span>
            <strong className="text-white hover:underline">{senderName}</strong> começou a te seguir na guilda!
          </span>
        );
      default:
        return (
          <span>
            <strong className="text-white hover:underline">{senderName}</strong> interagiu com o seu perfil.
          </span>
        );
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 font-sans select-none">
      
      <div className="flex items-center justify-between border-b border-gamer-muted pb-4 mb-6">
        <div>
          <h1 className="font-display font-extrabold text-2xl text-white flex items-center gap-2">
            <Bell className="w-6 h-6 text-neon-purple" /> Central de Alertas
          </h1>
          <p className="text-xs text-gray-400 mt-1">Veja quem está interagindo com suas jogadas em tempo real.</p>
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="bg-gamer-card border border-gamer-muted rounded-xl p-8 text-center text-gray-500">
          <Bell className="w-10 h-10 text-gray-600 mx-auto mb-2" />
          <p className="text-sm font-semibold">Nenhum alerta pendente.</p>
          <p className="text-xs text-gray-600 mt-1">Interaja com a guilda para chamar atenção e ganhar seguidores!</p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {notifications.map((notif) => (
            <div 
              key={notif.id}
              className={`bg-gamer-card border rounded-xl p-4 flex items-start gap-3.5 transition hover:border-neon-purple/40 ${
                notif.is_read ? 'border-gamer-muted/60' : 'border-neon-purple bg-neon-purple/5'
              }`}
            >
              <div className="shrink-0 mt-1">
                {getNotifIcon(notif.type)}
              </div>

              {notif.sender && (
                <Link to={`/profile/${notif.sender.username}`} className="shrink-0">
                  <img 
                    src={notif.sender.avatar_url || '/uploads/default-avatar.png'} 
                    alt={notif.sender.username} 
                    className="w-10 h-10 rounded-full object-cover border border-gamer-muted"
                    referrerPolicy="no-referrer"
                  />
                </Link>
              )}

              <div className="flex-grow">
                <p className="text-gray-300 text-sm leading-relaxed">
                  {getNotifText(notif)}
                </p>
                <span className="block text-[10px] text-gray-600 font-mono mt-1">
                  {new Date(notif.created_at).toLocaleString()}
                </span>
              </div>

              {/* Se tiver post vinculado, colocar um atalho para ver o post */}
              {notif.post_id && (
                <Link 
                  to="/"
                  className="bg-gamer-muted hover:bg-neon-purple p-2 rounded-lg text-gray-400 hover:text-white transition cursor-pointer self-center"
                  title="Ver Postagem"
                >
                  <Eye className="w-4 h-4" />
                </Link>
              )}
            </div>
          ))}
        </div>
      )}

    </div>
  );
};
export default Notifications;
