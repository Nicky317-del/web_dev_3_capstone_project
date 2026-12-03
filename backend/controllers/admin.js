import User from '../models/User.js';
import { h } from '../utils/asyncHandler.js';

export const listUsers = h(async (req, res) => {
  res.json(await User.find().select('-password -refreshToken').sort('-createdAt'));
});

export const setRole = h(async (req, res) => {
  const { role } = req.body;
  if (!['viewer', 'creator', 'admin'].includes(role)) return res.status(400).json({ message: 'Invalid role' });
  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select('-password -refreshToken');
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json(user);
});

export const deleteUser = h(async (req, res) => {
  if (req.params.id === req.user.id) return res.status(400).json({ message: "You can't delete yourself" });
  await User.findByIdAndDelete(req.params.id);
  res.json({ message: 'User deleted' });
});
