import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Community } from '../types';
import { 
  Image as ImageIcon, 
  Globe, 
  Users, 
  Send, 
  X,
  Plus
} from 'lucide-react';

interface CreatePostProps {
  onPostCreated: () => void;
  defaultCommunityId?: number;
}

export const CreatePost: React.FC<CreatePostProps> = ({ onPostCreated, defaultCommunityId }) => {
  const { user } = useAuth();
  const [content, setContent] = useState('');
  const [communities, setCommunities] = useState<Community[]>([]);
  const [selectedCommunityId, setSelectedCommunityId] = useState<string>(defaultCommunityId?.toString() || 'public');
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    
    // Carregar comunidades do usuário para preencher o seletor
    const fetchUserCommunities = async () => {
      try {
        const res = await api.get('/communities/user');
        setCommunities(res.data.communities);
      } catch (err) {
        console.error('Erro ao buscar comunidades do usuário:', err);
      }
    };

    fetchUserCommunities();
  }, [user]);

  if (!user) return null;

  const handleImageChange = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      setImage(file);
      const reader = new FileReader();
      reader.onload = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      alert('Por favor, selecione apenas arquivos de imagem.');
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleImageChange(e.target.files[0]);
    }
  };

  // Drag and Drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleImageChange(e.dataTransfer.files[0]);
    }
  };

  const handleRemoveImage = () => {
    setImage(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && !image) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('content', content);
      
      if (selectedCommunityId && selectedCommunityId !== 'public') {
        formData.append('community_id', selectedCommunityId);
      }

      if (image) {
        formData.append('image', image);
      }

      await api.post('/posts/create', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setContent('');
      handleRemoveImage();
      setSelectedCommunityId(defaultCommunityId?.toString() || 'public');
      onPostCreated();
    } catch (err: any) {
      console.error('Erro ao criar post:', err);
      alert(err.response?.data?.error || 'Erro ao criar post gamer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gamer-card border border-gamer-muted rounded-xl p-4 mb-6 shadow-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        
        {/* Superior: Avatar + Seletor de Escopo */}
        <div className="flex items-center gap-3">
          <img 
            src={user.avatar_url || '/uploads/default-avatar.png'} 
            alt={user.username} 
            className="w-10 h-10 rounded-full object-cover border border-neon-purple"
            referrerPolicy="no-referrer"
          />
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
            <span className="text-sm font-semibold text-white">@{user.username}</span>
            
            {/* Seletor de Escopo (Público ou Comunidade) */}
            <div className="relative">
              <select
                value={selectedCommunityId}
                onChange={(e) => setSelectedCommunityId(e.target.value)}
                className="appearance-none bg-gamer-dark border border-gamer-muted text-xs text-gray-300 rounded-lg pl-8 pr-8 py-1.5 focus:outline-none focus:border-neon-purple cursor-pointer transition-all font-medium"
              >
                <option value="public">Público (Geral)</option>
                {communities.map((comm) => (
                  <option key={comm.id} value={comm.id}>
                    🎮 {comm.name}
                  </option>
                ))}
              </select>
              <div className="absolute left-2.5 top-2.5 text-gray-500 pointer-events-none">
                {selectedCommunityId === 'public' ? (
                  <Globe className="w-3.5 h-3.5" />
                ) : (
                  <Users className="w-3.5 h-3.5 text-neon-purple" />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Input de Texto */}
        <textarea
          placeholder="O que você está jogando ou pensando agora? Compartilhe com a guilda..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full bg-transparent text-gray-100 placeholder-gray-500 text-sm focus:outline-none min-h-[90px] resize-none py-1 border-b border-gamer-muted/40"
        />

        {/* Área de Drag & Drop para Upload de Mídia */}
        {imagePreview ? (
          <div className="relative rounded-lg overflow-hidden border border-gamer-muted max-h-[300px] bg-gamer-dark flex items-center justify-center">
            <img 
              src={imagePreview} 
              alt="Prévia de upload" 
              className="max-h-[300px] object-contain w-full"
            />
            <button
              type="button"
              onClick={handleRemoveImage}
              className="absolute top-2.5 right-2.5 bg-black/60 hover:bg-black/80 text-white rounded-full p-1.5 transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div 
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center ${
              dragActive 
                ? 'border-neon-purple bg-neon-purple/5' 
                : 'border-gamer-muted hover:border-neon-purple/40 hover:bg-gamer-muted/20'
            }`}
          >
            <ImageIcon className="w-8 h-8 text-gray-500 mb-2" />
            <p className="text-xs text-gray-400 font-medium">
              Arrastar e soltar imagem gamer aqui, ou <span className="text-neon-purple">navegar arquivos</span>
            </p>
            <p className="text-[10px] text-gray-600 mt-1 font-mono">JPG, PNG, GIF ou WEBP (Max 5MB)</p>
          </div>
        )}

        {/* Mapeamento de Arquivos Escondido */}
        <input 
          type="file"
          ref={fileInputRef}
          onChange={handleFileSelect}
          accept="image/*"
          className="hidden"
        />

        {/* Inferior: Ações e Botão de Postar */}
        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-neon-purple transition-all font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4 text-neon-purple" />
            <span>Adicionar Foto de Jogo</span>
          </button>

          <button
            type="submit"
            disabled={loading || (!content.trim() && !image)}
            className="bg-neon-purple hover:bg-neon-purple-hover disabled:bg-gamer-muted disabled:text-gray-500 text-white font-semibold text-xs px-5 py-2.5 rounded-lg transition shadow-lg shadow-neon-purple/20 flex items-center gap-2 cursor-pointer"
          >
            {loading ? (
              <span>Publicando...</span>
            ) : (
              <>
                <span>Publicar</span>
                <Send className="w-3 h-3" />
              </>
            )}
          </button>
        </div>

      </form>
    </div>
  );
};
export default CreatePost;
