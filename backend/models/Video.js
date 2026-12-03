import mongoose from 'mongoose';
const { ObjectId } = mongoose.Schema.Types;

const videoSchema = new mongoose.Schema(
  {
    source: { type: String, enum: ['upload', 'youtube'], default: 'upload' },
    owner: { type: ObjectId, ref: 'User' },
    channel: { type: ObjectId, ref: 'Channel' },
    ytChannelTitle: { type: String },
    ytChannelId: { type: String },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    youtubeId: { type: String, required: true },
    tags: [{ type: String, lowercase: true, trim: true }],
    likes: [{ type: ObjectId, ref: 'User' }],
    views: { type: Number, default: 0 },
  },
  { timestamps: true }
);

videoSchema.index({ title: 'text', tags: 'text' });

export default mongoose.model('Video', videoSchema);