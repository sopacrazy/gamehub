import express from 'express';
import http from 'http';
import path from 'path';
import cors from 'cors';
import { Server } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import apiRouter from './server/routes/api';
import { errorHandler } from './server/middlewares/errorHandler';
import { messageRepository } from './server/repositories/messageRepository';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Habilitar CORS para permitir requisições do iframe do AI Studio e local
  app.use(cors({
    origin: '*',
    credentials: true
  }));

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Servir uploads estaticamente
  const uploadsPath = path.join(process.cwd(), 'uploads');
  app.use('/uploads', express.static(uploadsPath));

  // Registrar rotas de API
  app.use('/api', apiRouter);

  // Tratamento centralizado de erros para API
  app.use(errorHandler);

  // Configurar Servidor HTTP e Socket.IO
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    }
  });

  // Mapeamento de usuários online: userId -> socketId
  const onlineUsers = new Map<number, string>();

  io.on('connection', (socket) => {
    console.log(`[Socket.IO] Cliente conectado: ${socket.id}`);

    // Usuário entra no sistema e se registra
    socket.on('join', (userId: number) => {
      const id = Number(userId);
      if (id) {
        onlineUsers.set(id, socket.id);
        console.log(`[Socket.IO] Usuário registrado: ${id} no socket ${socket.id}`);
        // Notificar todos sobre a lista de usuários online
        io.emit('online_users', Array.from(onlineUsers.keys()));
      }
    });

    // Envio de mensagem direta via Socket
    socket.on('send_message', async (data: { senderId: number; receiverId: number; content: string }) => {
      const { senderId, receiverId, content } = data;
      try {
        const savedMsg = await messageRepository.saveMessage(senderId, receiverId, content);
        
        // Enviar para o remetente
        socket.emit('message_received', savedMsg);

        // Enviar para o destinatário, se estiver online
        const receiverSocketId = onlineUsers.get(Number(receiverId));
        if (receiverSocketId) {
          io.to(receiverSocketId).emit('message_received', savedMsg);
          // Emitir também uma notificação em tempo real de nova mensagem
          io.to(receiverSocketId).emit('chat_notification', {
            senderId,
            content: `Nova mensagem de @${savedMsg.sender_id}`
          });
        }
      } catch (err) {
        console.error('Erro ao enviar mensagem via Socket:', err);
      }
    });

    // Indicador de "digitando..."
    socket.on('typing', (data: { senderId: number; receiverId: number }) => {
      const receiverSocketId = onlineUsers.get(Number(data.receiverId));
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('typing_status', { senderId: data.senderId, isTyping: true });
      }
    });

    socket.on('stop_typing', (data: { senderId: number; receiverId: number }) => {
      const receiverSocketId = onlineUsers.get(Number(data.receiverId));
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('typing_status', { senderId: data.senderId, isTyping: false });
      }
    });

    // Trata emissão externa de notificações em tempo real
    socket.on('send_realtime_notification', (data: { userId: number; type: string; senderName: string }) => {
      const receiverSocketId = onlineUsers.get(Number(data.userId));
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('notification_received', {
          message: `@${data.senderName} gerou uma ação do tipo: ${data.type}`
        });
      }
    });

    // Desconexão
    socket.on('disconnect', () => {
      console.log(`[Socket.IO] Cliente desconectado: ${socket.id}`);
      // Remover das conexões ativas
      for (const [uid, sid] of onlineUsers.entries()) {
        if (sid === socket.id) {
          onlineUsers.delete(uid);
          console.log(`[Socket.IO] Usuário ${uid} desconectado`);
          break;
        }
      }
      // Broadcast atualizado
      io.emit('online_users', Array.from(onlineUsers.keys()));
    });
  });

  // Exportar io globalmente se precisarmos usar nos controllers (opcional)
  app.set('io', io);
  app.set('onlineUsers', onlineUsers);

  // Integrar Vite como middleware de desenvolvimento ou servir arquivos estáticos em produção
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] GameHub rodando em http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Server Fail] Erro crítico ao iniciar servidor:', err);
});
