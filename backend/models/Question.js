const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  questionText: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true,
    minlength: [3, 'Question text must be at least 3 characters'],
  },
  options: {
    type: [String],
    required: [true, 'Four options are required'],
    validate: [
      {
        validator(arr) {
          if (!Array.isArray(arr) || arr.length !== 4) return false;
          const trimmed = arr.map((opt) => (typeof opt === 'string' ? opt.trim() : ''));
          if (trimmed.some((opt) => opt.length === 0)) return false;
          return new Set(trimmed).size === 4;
        },
        message: 'Exactly four unique non-empty options are required',
      },
    ],
  },
  correctAnswer: {
    type: String,
    required: [true, 'Correct answer is required'],
    trim: true,
    select: false,
    validate: {
      validator(value) {
        return Array.isArray(this.options) && this.options.includes(value);
      },
      message: 'Correct answer must match one of the four options',
    },
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

questionSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Question', questionSchema);
