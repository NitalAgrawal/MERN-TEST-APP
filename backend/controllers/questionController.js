const mongoose = require('mongoose');
const Question = require('../models/Question');

const validateQuestionPayload = (body) => {
  const questionText = typeof body.questionText === 'string' ? body.questionText.trim() : '';
  const rawOptions = Array.isArray(body.options) ? body.options : [];
  const options = rawOptions.map((opt) => (typeof opt === 'string' ? opt.trim() : ''));
  const correctAnswer = typeof body.correctAnswer === 'string' ? body.correctAnswer.trim() : '';

  if (questionText.length < 3) {
    return { error: 'Question text must be at least 3 characters long' };
  }

  if (options.length !== 4 || options.some((opt) => opt.length === 0)) {
    return { error: 'Exactly four non-empty options are required' };
  }

  if (new Set(options).size !== 4) {
    return { error: 'All four options must be unique' };
  }

  if (!options.includes(correctAnswer)) {
    return { error: 'Correct answer must match one of the four options' };
  }

  return {
    data: { questionText, options, correctAnswer },
  };
};

const createQuestion = async (req, res, next) => {
  try {
    const { error, data } = validateQuestionPayload(req.body);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const question = await Question.create(data);

    return res.status(201).json({
      question: {
        _id: question._id,
        questionText: question.questionText,
        options: question.options,
        correctAnswer: question.correctAnswer,
        createdAt: question.createdAt,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const getAllQuestions = async (req, res, next) => {
  try {
    const questions = await Question.find()
      .select('+correctAnswer')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ questions });
  } catch (error) {
    return next(error);
  }
};

const updateQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid question ID' });
    }

    const question = await Question.findById(id).select('+correctAnswer');
    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }

    const { error, data } = validateQuestionPayload(req.body);
    if (error) {
      return res.status(400).json({ message: error });
    }

    question.questionText = data.questionText;
    question.options = data.options;
    question.correctAnswer = data.correctAnswer;
    await question.save();

    return res.status(200).json({
      question: {
        _id: question._id,
        questionText: question.questionText,
        options: question.options,
        correctAnswer: question.correctAnswer,
        createdAt: question.createdAt,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const deleteQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid question ID' });
    }

    const deleted = await Question.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Question not found' });
    }

    return res.status(200).json({ message: 'Question deleted successfully' });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createQuestion,
  getAllQuestions,
  updateQuestion,
  deleteQuestion,
};
