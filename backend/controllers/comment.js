import Comment from '../models/Comment.js';
import Video from '../models/Video.js';
import { h } from '../utils/asyncHandler.js';

export const listComments = h(async (req, res) => {
  const comments = await Comment.find({ video: req.params.id }).sort('-createdAt').populate('user', 'name');
  res.json(comments);
});

export const addComment = h(async (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ message: 'Comment text required' });
  if (!(await Video.exists({ _id: req.params.id }))) return res.status(404).json({ message: 'Video not found' });
  const c = await Comment.create({ video: req.params.id, user: req.user.id, text });
  res.status(201).json(await c.populate('user', 'name'));
});

export const deleteComment = h(async (req, res) => {
  const c = await Comment.findById(req.params.id);
  if (!c) return res.status(404).json({ message: 'Comment not found' });
  if (String(c.user) !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ message: 'Not allowed' });
  await c.deleteOne();
  res.json({ message: 'Comment deleted' });
});
