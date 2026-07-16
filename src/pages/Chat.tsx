import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getSocket } from '../services/socket';
import api from '../services/api';
import { Message, ChatSession, User } from '../types';
import { Send, User as UserIcon, MessageSquare, Flame } from 'lucide-react';

export const Chat: React.FC = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const queryOtherId = searchParams.get('other');

  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSession, setActiveSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [textInput, setTextInput] = useState('');
  const [isOtherTyping, setIsOtherTyping] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Carregar sessões iniciais
  const fetchSessions = async () => {
    try {
      const res = await api.get('/chat/sessions');
      setSessions(res.data.chats);
      return res.data.chats;
    } catch (err) {
      console.error('Erro ao buscar conversas:', err);
      return [];
    }
  };

  // Carregar mensagens de um usuário
  const fetchMessages = async (otherId: number) => {
    setLoadingMessages(true);
    try {
      const res = await api.get(`/chat/messages/${otherId}`);
      setMessages(res.data.messages);
      
      // Marcar mensagens como lidas
      await api.put(`/chat/read/${otherId}`);
      
      // Recarregar sessões para atualizar contadores
      fetchSessions();
    } catch (err) {
      console.error('Erro ao carregar mensagens:', err);
    } finally {
      setLoadingMessages(false);
    }
  };

  useEffect(() => {
    const initChat = async () => {
      setLoading(true);
      const loadedChats = await fetchSessions();
      
      // Se tiver query param '?other=ID', carregar ou criar conversa
      if (queryOtherId) {
        const targetId = Number(queryOtherId);
        
        // Verificar se já existe a sessão
        const existing = loadedChats.find((c: ChatSession) => c.other_user.id === targetId);
        if (existing) {
          setActiveSession(existing);
          await fetchMessages(targetId);
        } else {
          // Buscar info do outro usuário para criar sessão mock
          try {
            const userRes = await api.get(`/profile/id/${targetId}`);
            const otherGamer = userRes.data.user;
            
            const newMockSession: ChatSession = {
              other_user: {
                id: otherGamer.id,
                username: otherGamer.username,
                avatar_url: otherGamer.avatar_url,
                bio: otherGamer.bio
              },
              last_message: {
                id: 0,
                sender_id: user?.id || 0,
                receiver_id: otherGamer.id,
                content: 'Iniciando conversa...',
                is_read: 1,
                created_at: new Date().toISOString()
              },
              unread_count: 0
            };
            
            setActiveSession(newMockSession);
            setMessages([]);
          } catch (err) {
            console.error('Erro ao obter dados do usuário para chat:', err);
          }
        }
      } else if (loadedChats.length > 0) {
        // Selecionar o primeiro chat por padrão
        setActiveSession(loadedChats[0]);
        await fetchMessages(loadedChats[0].other_user.id);
      }
      setLoading(false);
    };

    initChat();
  }, [queryOtherId]);

  // Rolar para a última mensagem
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOtherTyping]);

  // Configurar Socket Listeners
  useEffect(() => {
    const socket = getSocket();
    if (!socket || !user) return;

    // Escutar novas mensagens em tempo real
    socket.on('direct_message', (msg: Message) => {
      // Se a mensagem pertence à conversa atualmente ativa
      if (activeSession && (msg.sender_id === activeSession.other_user.id || msg.receiver_id === activeSession.other_user.id)) {
        setMessages(prev => [...prev, msg]);
        // Limpar status de digitando do remetente
        setIsOtherTyping(false);
        // Marcar lido na API
        api.put(`/chat/read/${activeSession.other_user.id}`).then(() => fetchSessions());
      } else {
        // Recarregar sessões para atualizar contadores de não lidos no menu
        fetchSessions();
      }
    });

    // Escutar indicadores de digitação
    socket.on('typing_status', (data: { userId: number; typing: boolean }) => {
      if (activeSession && data.userId === activeSession.other_user.id) {
        setIsOtherTyping(data.typing);
      }
    });

    return () => {
      socket.off('direct_message');
      socket.off('typing_status');
    };
  }, [activeSession, user]);

  const handleSelectSession = async (session: ChatSession) => {
    setActiveSession(session);
    await fetchMessages(session.other_user.id);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim() || !activeSession || !user) return;

    const targetUserId = activeSession.other_user.id;
    const contentToSend = textInput;
    setTextInput('');

    // Emitir stop typing imediatamente ao enviar
    const socket = getSocket();
    if (socket) {
      socket.emit('stop_typing', { receiverId: targetUserId });
    }

    try {
      // Enviar mensagem via REST API
      const res = await api.post('/chat/send', {
        receiverId: targetUserId,
        content: contentToSend
      });

      // Atualizar localmente
      const newMsg = res.data.message;
      setMessages(prev => [...prev, newMsg]);
      
      // Atualizar sessões
      await fetchSessions();
    } catch (err) {
      console.error('Erro ao enviar mensagem:', err);
    }
  };

  // Emitir evento de digitação
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTextInput(e.target.value);
    
    if (!activeSession) return;
    const socket = getSocket();
    if (!socket) return;

    // Emitir digitação
    socket.emit('typing', { receiverId: activeSession.other_user.id });

    // Limpar timeout antigo
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Setar timeout para parar de digitar depois de 1.5s
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('stop_typing', { receiverId: activeSession.other_user.id });
    }, 1500);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-500 font-mono">
        <div className="w-8 h-8 rounded-full border-2 border-t-neon-purple border-gamer-muted animate-spin mb-4" />
        <p>RECRUTANDO CANAIS DE COMUNICAÇÃO...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 font-sans select-none">
      <div className="bg-gamer-card border border-gamer-muted rounded-2xl overflow-hidden shadow-2xl h-[calc(100vh-140px)] min-h-[500px] grid grid-cols-1 md:grid-cols-12">
        
        {/* Esquerda: Lista de Conversas (35%) */}
        <div className="md:col-span-4 border-r border-gamer-muted flex flex-col bg-gamer-card">
          <div className="p-4 border-b border-gamer-muted">
            <h2 className="font-display font-extrabold text-lg text-white flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-neon-purple" /> Canal de Voz (DMs)
            </h2>
            <p className="text-[10px] text-gray-500 font-mono mt-0.5">SESSÕES EM TEMPO REAL ATIVAS</p>
          </div>

          <div className="flex-grow overflow-y-auto divide-y divide-gamer-muted/30">
            {sessions.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <MessageSquare className="w-10 h-10 text-gray-600 mx-auto mb-2" />
                <p className="text-xs font-semibold">Nenhuma DM iniciada.</p>
                <p className="text-[10px] text-gray-600 mt-1">Vá no perfil de um gamer e clique em "Mandar Mensagem"!</p>
              </div>
            ) : (
              sessions.map(sess => {
                const isSelected = activeSession && sess.other_user.id === activeSession.other_user.id;
                return (
                  <button
                    key={sess.other_user.id}
                    onClick={() => handleSelectSession(sess)}
                    className={`w-full p-4 flex items-center justify-between text-left transition-all cursor-pointer ${
                      isSelected 
                        ? 'bg-gamer-muted/60 border-l-4 border-neon-purple text-white' 
                        : 'hover:bg-gamer-muted/30 text-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <img 
                        src={sess.other_user.avatar_url || '/uploads/default-avatar.png'} 
                        alt={sess.other_user.username} 
                        className="w-10 h-10 rounded-full object-cover border border-gamer-muted"
                      />
                      <div className="truncate">
                        <p className="font-display font-bold text-xs">@{sess.other_user.username}</p>
                        <p className="text-[11px] text-gray-500 truncate max-w-[180px] mt-0.5 font-mono">{sess.last_message.content}</p>
                      </div>
                    </div>

                    {/* Badge de não lidos */}
                    {sess.unread_count > 0 && (
                      <span className="bg-neon-magenta text-white font-bold text-[10px] px-2 py-0.5 rounded-full animate-pulse">
                        {sess.unread_count}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Direita: Sala de Chat Ativa (65%) */}
        <div className="md:col-span-8 flex flex-col justify-between bg-gamer-dark/30 h-full">
          {activeSession ? (
            <>
              {/* Header do Chat */}
              <div className="p-4 bg-gamer-card border-b border-gamer-muted flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img 
                    src={activeSession.other_user.avatar_url || '/uploads/default-avatar.png'} 
                    alt={activeSession.other_user.username} 
                    className="w-10 h-10 rounded-full object-cover border border-neon-purple"
                  />
                  <div>
                    <h3 className="font-display font-bold text-sm text-white">@{activeSession.other_user.username}</h3>
                    {isOtherTyping ? (
                      <p className="text-[10px] text-neon-green-accent font-mono animate-pulse">Digitando resposta gamer...</p>
                    ) : (
                      <p className="text-[10px] text-gray-500 font-mono">Conexão Estabelecida</p>
                    )}
                  </div>
                </div>

                <Link 
                  to={`/profile/${activeSession.other_user.username}`}
                  className="text-xs text-neon-purple hover:underline font-semibold font-mono"
                >
                  Ver Perfil
                </Link>
              </div>

              {/* Corpo das Mensagens */}
              <div className="flex-grow overflow-y-auto p-4 space-y-3.5">
                {loadingMessages ? (
                  <p className="text-xs text-gray-500 text-center italic font-mono uppercase">Decodificando mensagens...</p>
                ) : messages.length === 0 ? (
                  <p className="text-xs text-gray-500 text-center py-8">Início do canal direto. Envie uma mensagem!</p>
                ) : (
                  messages.map(msg => {
                    const isOwn = msg.sender_id === user?.id;
                    return (
                      <div 
                        key={msg.id}
                        className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`max-w-[70%] rounded-xl px-4 py-2.5 text-xs shadow-lg ${
                          isOwn 
                            ? 'bg-neon-purple text-white rounded-tr-none' 
                            : 'bg-gamer-card border border-gamer-muted text-gray-200 rounded-tl-none'
                        }`}>
                          <p className="leading-relaxed break-words">{msg.content}</p>
                          <span className="block text-[8px] text-right text-gray-400 mt-1 font-mono">
                            {new Date(msg.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}

                {/* Indicador de Digitação Aninhado */}
                {isOtherTyping && (
                  <div className="flex justify-start">
                    <div className="bg-gamer-card/50 border border-gamer-muted/40 rounded-xl rounded-tl-none px-4 py-2 text-[10px] text-neon-green-accent font-mono animate-pulse">
                      @{activeSession.other_user.username} está escrevendo...
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Formulário de Envio */}
              <form onSubmit={handleSend} className="p-4 bg-gamer-card border-t border-gamer-muted flex gap-2">
                <input 
                  type="text"
                  placeholder="Escreva sua mensagem gamer na guilda..."
                  value={textInput}
                  onChange={handleInputChange}
                  className="flex-grow bg-gamer-dark border border-gamer-muted rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-neon-purple text-white transition-all"
                />
                <button
                  type="submit"
                  disabled={!textInput.trim()}
                  className="bg-neon-purple hover:bg-neon-purple-hover disabled:bg-gamer-muted disabled:text-gray-500 text-white font-bold p-3 rounded-xl transition cursor-pointer flex items-center justify-center shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center p-8 text-gray-500">
              <MessageSquare className="w-16 h-16 text-gray-600 mb-3" />
              <p className="text-sm font-semibold text-gray-400">Nenhum canal ativo selecionado.</p>
              <p className="text-xs text-gray-500 mt-1">Selecione uma guilda gamer na barra lateral para carregar conversações.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
export default Chat;
