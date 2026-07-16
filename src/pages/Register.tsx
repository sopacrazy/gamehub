import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Gamepad2, User, Mail, Lock, AlertCircle } from 'lucide-react';

export const Register: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await register(username, email, password);
      navigate('/');
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error || 'Erro ao registrar nova conta gamer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gamer-dark px-4 py-8 relative overflow-hidden font-sans">
      {/* Background Decorativo */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-neon-purple/10 blur-[120px]" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-neon-green-accent/5 blur-[120px]" />

      <div className="w-full max-w-md bg-gamer-card border border-gamer-muted p-8 rounded-2xl shadow-2xl relative z-10">
        
        {/* Linha Neon no Topo */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-neon-purple to-neon-green-accent rounded-t-2xl" />

        <div className="flex flex-col items-center mb-6">
          <div className="flex items-center gap-2 mb-2">
            <Gamepad2 className="w-8 h-8 text-neon-purple" />
            <span className="font-display font-extrabold text-xl tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-neon-purple to-neon-green-accent">
              GAME<span className="text-white">HUB</span>
            </span>
          </div>
          <h3 className="font-display font-extrabold text-2xl text-white text-center">
            Criar Registro Gamer
          </h3>
          <p className="text-xs text-gray-400 text-center mt-1">Inscreva-se para entrar na comunidade eSports global.</p>
        </div>

        {error && (
          <div className="bg-neon-magenta/10 border border-neon-magenta text-neon-magenta rounded-xl p-3.5 mb-5 flex items-start gap-3 text-xs leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5 font-mono">Apelido (Username)</label>
            <div className="relative">
              <input 
                type="text"
                placeholder="Ex: faker_fan"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-gamer-dark border border-gamer-muted rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-neon-purple text-gray-200 transition-all"
              />
              <User className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5 font-mono">E-mail de Cadastro</label>
            <div className="relative">
              <input 
                type="email"
                placeholder="faker@gamehub.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-gamer-dark border border-gamer-muted rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-neon-purple text-gray-200 transition-all"
              />
              <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5 font-mono">Senha de Segurança</label>
            <div className="relative">
              <input 
                type="password"
                placeholder="Mínimo 6 caracteres"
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
            {loading ? 'Sincronizando Dados...' : 'Registrar e Jogar'}
          </button>
        </form>

        <p className="text-center text-xs text-gray-400 mt-6 font-sans">
          Já possui conta cadastrada?{' '}
          <Link to="/login" className="text-neon-green-accent hover:underline font-semibold font-mono">
            Conectar na Arena
          </Link>
        </p>

      </div>
    </div>
  );
};
export default Register;
