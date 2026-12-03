import Channel from '../models/Channel.js';
import User from '../models/User.js';
import Video from '../models/Video.js';
import { h } from '../utils/asyncHandler.js';

export const createChannel = h(async (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ message: 'Channel name required' });
  if (await Channel.findOne({ owner: req.user.id })) return res.status(409).json({ message: 'You already have a channel' });
  const channel = await Channel.create({ owner: req.user.id, name, description });
  res.status(201).json(channel);
});

export const getMyChannel = h(async (req, res) => {
  const channel = await Channel.findOne({ owner: req.user.id });
  if (!channel) return res.status(404).json({ message: 'No channel yet' });
  res.json(channel);
});

export const getChannel = h(async (req, res) => {
  const channel = await Channel.findById(req.params.id);
  if (!channel) return res.status(404).json({ message: 'Channel not found' });
  const videos = await Video.find({ channel: channel._id }).sort('-createdAt');
  res.json({
    ...channel.toObject(),
    subscribers: undefined,
    subscriberCount: channel.subscribers.length,
    videos,
  });
});

export const toggleSubscribe = h(async (req, res) => {
  const channel = await Channel.findById(req.params.id);
  if (!channel) return res.status(404).json({ message: 'Channel not found' });
  if (String(channel.owner) === req.user.id) return res.status(400).json({ message: "You can't subscribe to your own channel" });
  const subscribed = channel.subscribers.some((u) => String(u) === req.user.id);
  const op = subscribed ? '$pull' : '$addToSet';
  await Channel.findByIdAndUpdate(channel._id, { [op]: { subscribers: req.user.id } });
  await User.findByIdAndUpdate(req.user.id, { [op]: { subscriptions: channel._id } });
  res.json({ subscribed: !subscribed, subscriberCount: channel.subscribers.length + (subscribed ? -1 : 1) });
});

export const mySubscriptions = h(async (req, res) => {
  const user = await User.findById(req.user.id).populate('subscriptions', 'name description');
  res.json(user.subscriptions);
});
