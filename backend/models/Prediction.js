import mongoose from 'mongoose';

const predictionSchema = new mongoose.Schema({
  uId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  raceRound: {
    type: String,
    required: true
  },
  p1: {
    type: String,
    required: true
  },
  p2: {
    type: String,
    required: true
  },
  p3: {
    type: String,
    required: true
  },
  pointsEarned: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Avoid duplicate predictions per user per race
predictionSchema.index({ uId: 1, raceRound: 1 }, { unique: true });

const Prediction = mongoose.model('Prediction', predictionSchema);

export default Prediction;
