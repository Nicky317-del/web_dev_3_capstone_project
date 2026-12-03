import mongoose from 'mongoose';
const { ObjectId } = mongoose.Schema.Types;

const channelSchema = new mongoose.Schema(
  {
    owner: { type: ObjectId, ref: 'User', required: true, unique: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    subscribers: [{ type: ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

export default mongoose.model('Channel', channelSchema);
