import mongoose from 'mongoose';
const { ObjectId } = mongoose.Schema.Types;

const historySchema = new mongoose.Schema({
  user: { type: ObjectId, ref: 'User', required: true },
  video: { type: ObjectId, ref: 'Video', required: true },
  progressSeconds: { type: Number, default: 0 },
  duration: { type: Number, default: 0 },
  completed: { type: Boolean, default: false },
  watchedAt: { type: Date, default: Date.now },
});

historySchema.index({ user: 1, video: 1 }, { unique: true });

export default mongoose.model('History', historySchema);
