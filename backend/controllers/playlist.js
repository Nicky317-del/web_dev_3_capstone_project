import Playlist from '../models/Playlist.js';
import User from '../models/User.js';
import Video from '../models/Video.js';
import { h } from '../utils/asyncHandler.js';

const mine = async (req, res) => {
  const p = await Playlist.findById(req.params.id);
  if (!p) { res.status(404).json({ message: 'Playlist not found' }); return null; }
  if (String(p.user) !== req.user.id) { res.status(403).json({ message: 'Not your playlist' }); return null; }
  return p;
};

export const createPlaylist = h(async (req, res) => {
  if (!req.body.name) return res.status(400).json({ message: 'Playlist name required' });
  res.status(201).json(await Playlist.create({ user: req.user.id, name: req.body.name }));
});

export const myPlaylists = h(async (req, res) => {
  res.json(await Playlist.find({ user: req.user.id }).populate('videos', 'title youtubeId'));
});

export const addToPlaylist = h(async (req, res) => {
  const p = await mine(req, res); if (!p) return;
  if (!(await Video.exists({ _id: req.body.videoId }))) return res.status(404).json({ message: 'Video not found' });
  await Playlist.findByIdAndUpdate(p._id, { $addToSet: { videos: req.body.videoId } });
  res.json({ message: 'Added' });
});

export const removeFromPlaylist = h(async (req, res) => {
  const p = await mine(req, res); if (!p) return;
  await Playlist.findByIdAndUpdate(p._id, { $pull: { videos: req.params.videoId } });
  res.json({ message: 'Removed' });
});

export const deletePlaylist = h(async (req, res) => {
  const p = await mine(req, res); if (!p) return;
  await p.deleteOne();
  res.json({ message: 'Playlist deleted' });
});

// Watch later
export const getWatchLater = h(async (req, res) => {
  const u = await User.findById(req.user.id).populate('watchLater', 'title youtubeId');
  res.json(u.watchLater);
});

export const toggleWatchLater = h(async (req, res) => {
  const u = await User.findById(req.user.id);
  const has = u.watchLater.some((v) => String(v) === req.params.videoId);
  await User.findByIdAndUpdate(u._id, { [has ? '$pull' : '$addToSet']: { watchLater: req.params.videoId } });
  res.json({ saved: !has });
});
