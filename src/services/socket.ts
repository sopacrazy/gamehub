import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function connectSocket(userId: number): Socket {
  if (socket) {
    if (socket.connected) return socket;
    socket.connect();
    return socket;
  }

  // Conectar na mesma URL em que o app está rodando (mesma porta 3000)
  socket = io(window.location.origin, {
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000
  });

  socket.on('connect', () => {
    console.log('[Socket] Conectado ao servidor real-time!');
    socket?.emit('join', userId);
  });

  socket.on('disconnect', () => {
    console.log('[Socket] Desconectado');
  });

  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function getSocket(): Socket | null {
  return socket;
}
