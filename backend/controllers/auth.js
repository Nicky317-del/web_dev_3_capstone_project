import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { h } from '../utils/asyncHandler.js';

const signTokens = (user) => ({
  accessToken: jwt.sign({ id: user._id, role: user.role }, process.env.ACCESS_SECRET, { expiresIn: '15m' }),
  refreshToken: jwt.sign({ id: user._id }, process.env.REFRESH_SECRET, { expiresIn: '7d' }),
});

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

export const register = h(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'name, email and password are required' });
  if (await User.findOne({ email })) return res.status(409).json({ message: 'Email already registered' });
  // admins can never be created through public signup
  const safeRole = role === 'creator' ? 'creator' : 'viewer';
  const user = await User.create({ name, email, password, role: safeRole });
  const tokens = signTokens(user);
  user.refreshToken = tokens.refreshToken;
  await user.save();
  res.status(201).json({ user: publicUser(user), ...tokens });
});

export const login = h(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user || !(await user.comparePassword(password || ''))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  const tokens = signTokens(user);
  user.refreshToken = tokens.refreshToken;
  await user.save();
  res.json({ user: publicUser(user), ...tokens });
});

export const refresh = h(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(400).json({ message: 'refreshToken required' });
  let payload;
  try {
    payload = jwt.verify(refreshToken, process.env.REFRESH_SECRET);
  } catch {
    return res.status(401).json({ message: 'Invalid refresh token' });
  }
  const user = await User.findById(payload.id);
  if (!user || user.refreshToken !== refreshToken) return res.status(401).json({ message: 'Refresh token revoked' });
  const tokens = signTokens(user);
  user.refreshToken = tokens.refreshToken; // rotate
  await user.save();
  res.json(tokens);
});

export const logout = h(async (req, res) => {
  await User.findByIdAndUpdate(req.user.id, { $unset: { refreshToken: 1 } });
  res.json({ message: 'Logged out' });
});

export const me = h(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json(publicUser(user));
});
