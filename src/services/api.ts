import axios from 'axios';

// Usar o APP_URL configurado no ambiente se disponível, senão padrão local
const API_URL = '/api';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Interceptor para adicionar o token de acesso em cada requisição
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('gamehub_access_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor para tratar expiração de token e fazer refresh automático
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    // Se o erro for 401 e a requisição ainda não foi re-tentada
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      const refreshToken = localStorage.getItem('gamehub_refresh_token');
      if (!refreshToken) {
        // Sem refresh token, redirecionar para logout/login
        logoutUser();
        return Promise.reject(error);
      }

      try {
        // Tentar obter novos tokens usando o refresh token
        // Usamos uma chamada axios limpa para evitar loops de interceptor
        const response = await axios.post('/api/auth/refresh', { refreshToken });
        const { accessToken, refreshToken: newRefreshToken } = response.data;

        localStorage.setItem('gamehub_access_token', accessToken);
        localStorage.setItem('gamehub_refresh_token', newRefreshToken);

        // Atualizar cabeçalho e repetir a chamada original
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        // Se falhar o refresh, desconectar o usuário
        logoutUser();
        return Promise.reject(refreshError);
      }
    }
    
    return Promise.reject(error);
  }
);

function logoutUser() {
  localStorage.removeItem('gamehub_access_token');
  localStorage.removeItem('gamehub_refresh_token');
  localStorage.removeItem('gamehub_user');
  if (window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
}
export default api;
