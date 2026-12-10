const mongoose = require('mongoose');

const attemptSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  questions: {
    type: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Question',
        required: true,
      },
    ],
    required: true,
    validate: {
      validator(arr) {
        return Array.isArray(arr) && arr.length === 10;
      },
      message: 'A test attempt must contain exactly 10 questions',
    },
  },
  answers: {
    type: Map,
    of: String,
    default: {},
  },
  startTime: {
    type: Date,
    required: true,
  },
  expiryTime: {
    type: Date,
    required: true,
  },
  submittedAt: {
    type: Date,
    default: null,
  },
  timeTaken: {
    type: Number,
    default: 0,
    min: 0,
  },
  score: {
    type: Number,
    default: 0,
    min: 0,
  },
  correctCount: {
    type: Number,
    default: 0,
    min: 0,
  },
  wrongCount: {
    type: Number,
    default: 0,
    min: 0,
  },
  unansweredCount: {
    type: Number,
    default: 0,
    min: 0,
  },
  status: {
    type: String,
    enum: ['IN_PROGRESS', 'SUBMITTED'],
    default: 'IN_PROGRESS',
  },
});

attemptSchema.index({ userId: 1, submittedAt: -1 });
attemptSchema.index(
  { userId: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'IN_PROGRESS' },
  }
);

module.exports = mongoose.model('Attempt', attemptSchema);
