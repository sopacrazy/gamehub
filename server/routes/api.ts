import { Router } from 'express';
import { authController } from '../controllers/authController';
import { profileController } from '../controllers/profileController';
import { postController } from '../controllers/postController';
import { communityController } from '../controllers/communityController';
import { chatController } from '../controllers/chatController';
import { notificationController } from '../controllers/notificationController';
import { authMiddleware } from '../middlewares/authMiddleware';
import { upload } from '../middlewares/uploadMiddleware';

const router = Router();

// ==========================================
// 1. ROTAS DE AUTENTICAÇÃO (/api/auth)
// ==========================================
const authRouter = Router();
authRouter.post('/register', authController.register);
authRouter.post('/login', authController.login);
authRouter.post('/refresh', authController.refresh);
authRouter.post('/recover-password', authController.recoverPassword);
authRouter.get('/me', authMiddleware, authController.me);
router.use('/auth', authRouter);

// ==========================================
// 2. ROTAS DE PERFIL / SEGUIR (/api/profile)
// ==========================================
const profileRouter = Router();
profileRouter.get('/search', authMiddleware, profileController.searchUsers);
profileRouter.get('/:username', authMiddleware, profileController.getProfile);
profileRouter.put(
  '/update',
  authMiddleware,
  upload.fields([
    { name: 'avatar', maxCount: 1 },
    { name: 'banner', maxCount: 1 }
  ]),
  profileController.updateProfile
);
profileRouter.post('/follow/:userId', authMiddleware, profileController.follow);
profileRouter.post('/unfollow/:userId', authMiddleware, profileController.unfollow);
profileRouter.get('/followers/:userId', authMiddleware, profileController.getFollowersList);
profileRouter.get('/following/:userId', authMiddleware, profileController.getFollowingList);
router.use('/profile', profileRouter);

// ==========================================
// 3. ROTAS DE POSTS / FEED / COMENTÁRIOS (/api/posts)
// ==========================================
const postRouter = Router();
postRouter.get('/feed', authMiddleware, postController.getFeed);
postRouter.get('/community/:communityId', authMiddleware, postController.getCommunityFeed);
postRouter.get('/search', authMiddleware, postController.searchPosts);
postRouter.post('/create', authMiddleware, upload.single('image'), postController.create);
postRouter.delete('/:id', authMiddleware, postController.delete);
postRouter.post('/:id/like', authMiddleware, postController.like);
postRouter.post('/:id/unlike', authMiddleware, postController.unlike);
postRouter.post('/:id/comment', authMiddleware, postController.addComment);
postRouter.get('/:id/comments', authMiddleware, postController.getComments);
router.use('/posts', postRouter);

// ==========================================
// 4. ROTAS DE COMUNIDADES (/api/communities)
// ==========================================
const communityRouter = Router();
communityRouter.get('/user', authMiddleware, communityController.getUserCommunities);
communityRouter.get('/search', authMiddleware, communityController.searchCommunities);
communityRouter.get('/:id', authMiddleware, communityController.getDetails);
communityRouter.post(
  '/create',
  authMiddleware,
  upload.fields([
    { name: 'logo', maxCount: 1 },
    { name: 'banner', maxCount: 1 }
  ]),
  communityController.create
);
communityRouter.post('/:id/join', authMiddleware, communityController.join);
communityRouter.post('/:id/leave', authMiddleware, communityController.leave);
communityRouter.get('/:id/members', authMiddleware, communityController.getMembers);
communityRouter.put('/:id/role', authMiddleware, communityController.updateRole);
router.use('/communities', communityRouter);

// ==========================================
// 5. ROTAS DE CHAT MENSAGENS (/api/chat)
// ==========================================
const chatRouter = Router();
chatRouter.get('/sessions', authMiddleware, chatController.getRecentChats);
chatRouter.get('/history/:otherUserId', authMiddleware, chatController.getChatHistory);
chatRouter.post('/read/:otherUserId', authMiddleware, chatController.markAsRead);
router.use('/chat', chatRouter);

// ==========================================
// 6. ROTAS DE NOTIFICAÇÕES (/api/notifications)
// ==========================================
const notificationRouter = Router();
notificationRouter.get('/', authMiddleware, notificationController.getNotifications);
notificationRouter.post('/read', authMiddleware, notificationController.markAllAsRead);
notificationRouter.get('/unread-count', authMiddleware, notificationController.getUnreadCount);
router.use('/notifications', notificationRouter);

export default router;
