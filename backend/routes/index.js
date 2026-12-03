import { Router } from 'express';
import { verifyToken, authorize } from '../middleware/auth.js';
import * as auth from '../controllers/auth.js';
import * as channel from '../controllers/channel.js';
import * as video from '../controllers/video.js';
import * as comment from '../controllers/comment.js';
import * as playlist from '../controllers/playlist.js';
import * as history from '../controllers/history.js';
import * as dashboard from '../controllers/dashboard.js';
import * as admin from '../controllers/admin.js';
import * as youtube from '../controllers/youtube.js';

const r = Router();
const creator = [verifyToken, authorize('creator', 'admin')];

// Auth
r.post('/auth/register', auth.register);
r.post('/auth/login', auth.login);
r.post('/auth/refresh', auth.refresh);
r.post('/auth/logout', verifyToken, auth.logout);
r.get('/auth/me', verifyToken, auth.me);

// Channels
r.post('/channels', ...creator, channel.createChannel);
r.get('/channels/mine', ...creator, channel.getMyChannel);
r.get('/channels/subscriptions', verifyToken, channel.mySubscriptions);
r.get('/channels/:id', channel.getChannel);
r.post('/channels/:id/subscribe', verifyToken, channel.toggleSubscribe);

// Videos
r.get('/videos', video.listVideos);
r.post('/videos', ...creator, video.addVideo);
r.get('/videos/:id', video.getVideo);
r.delete('/videos/:id', ...creator, video.deleteVideo);
r.get('/videos/:id/like', verifyToken, video.likeStatus);
r.post('/videos/:id/like', verifyToken, video.toggleLike);

// Comments
r.get('/videos/:id/comments', comment.listComments);
r.post('/videos/:id/comments', verifyToken, comment.addComment);
r.delete('/comments/:id', verifyToken, comment.deleteComment);

// Playlists + watch later
r.get('/playlists', verifyToken, playlist.myPlaylists);
r.post('/playlists', verifyToken, playlist.createPlaylist);
r.post('/playlists/:id/videos', verifyToken, playlist.addToPlaylist);
r.delete('/playlists/:id/videos/:videoId', verifyToken, playlist.removeFromPlaylist);
r.delete('/playlists/:id', verifyToken, playlist.deletePlaylist);
r.get('/watch-later', verifyToken, playlist.getWatchLater);
r.post('/watch-later/:videoId', verifyToken, playlist.toggleWatchLater);

// History + continue watching
r.get('/history', verifyToken, history.getHistory);
r.delete('/history', verifyToken, history.clearHistory);
r.get('/history/continue', verifyToken, history.continueWatching);
r.get('/history/:videoId', verifyToken, history.getProgress);
r.put('/history/:videoId', verifyToken, history.saveProgress);

// Creator dashboard
r.get('/dashboard', ...creator, dashboard.creatorStats);

// Admin
r.get('/admin/users', verifyToken, authorize('admin'), admin.listUsers);
r.patch('/admin/users/:id/role', verifyToken, authorize('admin'), admin.setRole);
r.delete('/admin/users/:id', verifyToken, authorize('admin'), admin.deleteUser);

// YouTube
r.get('/youtube/search', youtube.search);
r.get('/youtube/trending', youtube.trending);
r.post('/youtube/import', youtube.importVideo);
r.get('/youtube/subscriptions', verifyToken, youtube.mySubs);
r.post('/youtube/subscriptions', verifyToken, youtube.toggleSub);

export default r;
