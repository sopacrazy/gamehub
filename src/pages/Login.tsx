import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Gamepad2, Mail, Lock, AlertCircle, Sparkles } from 'lucide-react';
import api from '../services/api';

export const Login: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [recoverEmail, setRecoverEmail] = useState('');
  const [showRecover, setShowRecover] = useState(false);
  const [recoverMessage, setRecoverMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error || 'Falha ao autenticar. Verifique suas credenciais.');
    } finally {
      setLoading(false);
    }
  };

  const handleRecoverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setRecoverMessage(null);

    try {
      const res = await api.post('/auth/recover-password', { email: recoverEmail });
      setRecoverMessage(res.data.message);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error || 'Erro ao processar recuperação.');
    }
  };

  // Helper de login rápido para testes fáceis
  const handleQuickLogin = async (selectedEmail: string) => {
    setEmail(selectedEmail);
    setPassword('123456');
    setError(null);
    setLoading(true);
    try {
      await login(selectedEmail, '123456');
      navigate('/');
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error || 'Falha no login rápido.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gamer-dark px-4 py-8 relative overflow-hidden font-sans">
      
      {/* Background Decorativo Neon */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-neon-purple/10 blur-[120px]" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-neon-green-accent/5 blur-[120px]" />

      <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-12 gap-8 z-10">
        
        {/* Esquerda: Marketing Gamer */}
        <div className="md:col-span-6 flex flex-col justify-center text-left space-y-6">
          <div className="flex items-center gap-3">
            <Gamepad2 className="w-12 h-12 text-neon-purple animate-bounce" />
            <h1 className="font-display font-extrabold text-4xl tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-neon-purple to-neon-green-accent">
              GAME<span className="text-white">HUB</span>
            </h1>
          </div>
          
          <h2 className="font-display font-bold text-3xl text-white leading-tight">
            A rede social definitiva para os <span className="text-neon-green-accent">Gamers de elite</span>.
          </h2>
          
          <p className="text-gray-400 text-sm leading-relaxed max-w-md">
            Conecte-se com sua guilda, discuta patches de atualizações, monte equipes para ranqueadas e compartilhe suas melhores jogadas em comunidades exclusivas de cada jogo.
          </p>

          <div className="flex items-center gap-4 text-xs text-gray-500 font-mono">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-neon-green-accent animate-ping" />
              <span>Real-Time Socket.IO</span>
            </div>
            <span>•</span>
            <span>MySQL Schema-ready</span>
            <span>•</span>
            <span>Estética Cyberpunk</span>
          </div>
          
          {/* PAINEL DE SEED ACCOUNTS (Fantástica Usabilidade) */}
          <div className="bg-gamer-card/60 border border-gamer-muted rounded-xl p-4 space-y-3 shadow-lg">
            <div className="flex items-center gap-2 text-neon-green-accent text-xs font-bold uppercase tracking-wider font-mono">
              <Sparkles className="w-4 h-4 text-neon-green-accent" />
              <span>Contas de Teste (Senha: 123456)</span>
            </div>
            <p className="text-[11px] text-gray-400">Clique em qualquer conta abaixo para entrar instantaneamente com dados seed:</p>
            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => handleQuickLogin('faker@gamehub.com')}
                className="bg-gamer-dark/80 hover:bg-neon-purple/20 border border-gamer-muted/60 text-[11px] font-mono p-2 rounded text-left transition-all text-gray-300 cursor-pointer"
              >
                🎮 @faker_fan (LoL)
              </button>
              <button 
                onClick={() => handleQuickLogin('geralt@gamehub.com')}
                className="bg-gamer-dark/80 hover:bg-neon-purple/20 border border-gamer-muted/60 text-[11px] font-mono p-2 rounded text-left transition-all text-gray-300 cursor-pointer"
              >
                ⚔️ @cyber_geralt (RPG)
              </button>
              <button 
                onClick={() => handleQuickLogin('lara@gamehub.com')}
                className="bg-gamer-dark/80 hover:bg-neon-purple/20 border border-gamer-muted/60 text-[11px] font-mono p-2 rounded text-left transition-all text-gray-300 cursor-pointer"
              >
                💎 @pixel_lara (Indie)
              </button>
              <button 
                onClick={() => handleQuickLogin('chief@gamehub.com')}
                className="bg-gamer-dark/80 hover:bg-neon-purple/20 border border-gamer-muted/60 text-[11px] font-mono p-2 rounded text-left transition-all text-gray-300 cursor-pointer"
              >
                🔫 @master_chief_br (CS/Halo)
              </button>
            </div>
          </div>
        </div>

        {/* Direita: Formulário de Login */}
        <div className="md:col-span-6 flex items-center justify-center">
          <div className="w-full max-w-md bg-gamer-card border border-gamer-muted p-8 rounded-2xl shadow-2xl relative">
            
            {/* Linha Neon no Topo */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-neon-purple to-neon-green-accent rounded-t-2xl" />

            {!showRecover ? (
              <>
                <h3 className="font-display font-extrabold text-2xl text-white text-center mb-6">
                  Entrar na Arena
                </h3>

                {error && (
                  <div className="bg-neon-magenta/10 border border-neon-magenta text-neon-magenta rounded-xl p-3.5 mb-5 flex items-start gap-3 text-xs leading-relaxed">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5 font-mono">E-mail Gamer</label>
                    <div className="relative">
                      <input 
                        type="email"
                        placeholder="nome@gamehub.com"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-gamer-dark border border-gamer-muted rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-neon-purple text-gray-200 transition-all"
                      />
                      <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider font-mono">Senha</label>
                      <button 
                        type="button" 
                        onClick={() => { setShowRecover(true); setError(null); }}
                        className="text-xs text-neon-purple hover:text-white transition-all cursor-pointer font-mono"
                      >
                        Esqueceu a senha?
                      </button>
                    </div>
                    <div className="relative">
                      <input 
                        type="password"
                        placeholder="••••••••"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-gamer-dark border border-gamer-muted rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-neon-purple text-gray-200 transition-all"
                      />
                      <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-neon-purple to-neon-green-accent hover:opacity-95 text-white font-bold text-sm py-3 px-4 rounded-xl transition-all shadow-lg shadow-neon-purple/20 cursor-pointer mt-4"
                  >
                    {loading ? 'Sincronizando...' : 'Conectar Agora'}
                  </button>
                </form>

                <p className="text-center text-xs text-gray-400 mt-6">
                  Novo por aqui?{' '}
                  <Link to="/register" className="text-neon-green-accent hover:underline font-semibold font-mono">
                    Criar Perfil Gamer
                  </Link>
                </p>
              </>
            ) : (
              <>
                <h3 className="font-display font-extrabold text-2xl text-white text-center mb-2">
                  Recuperar Senha
                </h3>
                <p className="text-xs text-gray-400 text-center mb-6">
                  Insira seu e-mail cadastrado para enviarmos as instruções (enviado simulado via console).
                </p>

                {error && (
                  <div className="bg-neon-magenta/10 border border-neon-magenta text-neon-magenta rounded-xl p-3 mb-4 text-xs">
                    {error}
                  </div>
                )}

                {recoverMessage && (
                  <div className="bg-neon-green-accent/10 border border-neon-green-accent text-neon-green-accent rounded-xl p-3 mb-4 text-xs">
                    {recoverMessage}
                  </div>
                )}

                <form onSubmit={handleRecoverSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5 font-mono">E-mail Cadastrado</label>
                    <div className="relative">
                      <input 
                        type="email"
                        placeholder="nome@gamehub.com"
                        required
                        value={recoverEmail}
                        onChange={(e) => setRecoverEmail(e.target.value)}
                        className="w-full bg-gamer-dark border border-gamer-muted rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-neon-purple text-gray-200 transition-all"
                      />
                      <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-neon-purple hover:bg-neon-purple-hover text-white font-bold text-sm py-3 px-4 rounded-xl transition-all cursor-pointer"
                  >
                    Enviar Link de Recuperação
                  </button>

                  <button
                    type="button"
                    onClick={() => { setShowRecover(false); setError(null); setRecoverMessage(null); }}
                    className="w-full bg-transparent border border-gamer-muted hover:border-white text-gray-300 font-bold text-sm py-2.5 px-4 rounded-xl transition-all cursor-pointer"
                  >
                    Voltar para o Login
                  </button>
                </form>
              </>
            )}

          </div>
        </div>

      </div>
    </div>
  );
};
export default Login;
