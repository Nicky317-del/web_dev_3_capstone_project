import Video from '../models/Video.js';
import Channel from '../models/Channel.js';
import Comment from '../models/Comment.js';
import { extractYouTubeId } from '../utils/youtube.js';
import { h } from '../utils/asyncHandler.js';

const escapeRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const addVideo = h(async (req, res) => {
  const { title, description, url, tags } = req.body;
  const youtubeId = extractYouTubeId(url);
  if (!title || !youtubeId) return res.status(400).json({ message: 'Valid title and YouTube link required' });
  const channel = await Channel.findOne({ owner: req.user.id });
  if (!channel) return res.status(400).json({ message: 'Create a channel first' });
  const tagList = Array.isArray(tags) ? tags : String(tags || '').split(',');
  const video = await Video.create({
    owner: req.user.id,
    channel: channel._id,
    title,
    description,
    youtubeId,
    tags: tagList.map((t) => t.trim()).filter(Boolean),
  });
  res.status(201).json(video);
});

// GET /videos?search=&tag=&source=upload&page=&limit=
export const listVideos = h(async (req, res) => {
  const { search, tag } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 12, 50);
  const filter = {};
  if (search) {
    const rx = new RegExp(escapeRx(search), 'i');
    filter.$or = [{ title: rx }, { tags: rx }];
  }
  if (tag) filter.tags = String(tag).toLowerCase();
  // source=upload keeps videos saved from YouTube search out of the list
  if (req.query.source === 'upload') filter.source = { $ne: 'youtube' };
  const [videos, total] = await Promise.all([
    Video.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit).populate('channel', 'name'),
    Video.countDocuments(filter),
  ]);
  res.json({ videos, total, page, pages: Math.ceil(total / limit) });
});

export const getVideo = h(async (req, res) => {
  const video = await Video.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } }, { new: true }).populate('channel', 'name');
  if (!video) return res.status(404).json({ message: 'Video not found' });
  const obj = video.toObject();
  obj.likeCount = video.likes.length;
  delete obj.likes;
  res.json(obj);
});

export const likeStatus = h(async (req, res) => {
  const video = await Video.findById(req.params.id).select('likes');
  if (!video) return res.status(404).json({ message: 'Video not found' });
  res.json({ liked: video.likes.some((u) => String(u) === req.user.id), likeCount: video.likes.length });
});

export const toggleLike = h(async (req, res) => {
  const video = await Video.findById(req.params.id);
  if (!video) return res.status(404).json({ message: 'Video not found' });
  const liked = video.likes.some((u) => String(u) === req.user.id);
  await Video.findByIdAndUpdate(video._id, { [liked ? '$pull' : '$addToSet']: { likes: req.user.id } });
  res.json({ liked: !liked, likeCount: video.likes.length + (liked ? -1 : 1) });
});

export const deleteVideo = h(async (req, res) => {
  const video = await Video.findById(req.params.id);
  if (!video) return res.status(404).json({ message: 'Video not found' });
  if (String(video.owner) !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not allowed' });
  }
  await Comment.deleteMany({ video: video._id });
  await video.deleteOne();
  res.json({ message: 'Video deleted' });
});