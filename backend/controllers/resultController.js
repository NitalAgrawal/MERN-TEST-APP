const mongoose = require('mongoose');
const Attempt = require('../models/Attempt');
const Question = require('../models/Question');

const normalizeAnswersObject = (answers) => {
  if (!answers) return {};
  if (answers instanceof Map) {
    return Object.fromEntries(answers.entries());
  }
  return { ...answers };
};

const buildResultPayload = (attempt, questionsList) => {
  const questionMap = new Map(questionsList.map((q) => [q._id.toString(), q]));
  const answerObj = normalizeAnswersObject(attempt.answers);

  const breakdown = attempt.questions.map((qId) => {
    const idStr = qId.toString();
    const question = questionMap.get(idStr);
    const selectedAnswer = answerObj[idStr] || null;

    if (!question) {
      return {
        questionId: idStr,
        questionText: 'Question no longer available',
        options: [],
        selectedAnswer,
        correctAnswer: null,
        isCorrect: false,
        isUnanswered: !selectedAnswer,
      };
    }

    const isUnanswered = !selectedAnswer;
    const isCorrect = !isUnanswered && selectedAnswer === question.correctAnswer;

    return {
      questionId: idStr,
      questionText: question.questionText,
      options: question.options,
      selectedAnswer,
      correctAnswer: question.correctAnswer,
      isCorrect,
      isUnanswered,
    };
  });

  return {
    attemptId: attempt._id,
    status: attempt.status,
    totalQuestions: attempt.questions.length,
    score: attempt.score,
    correctCount: attempt.correctCount,
    wrongCount: attempt.wrongCount,
    unansweredCount: attempt.unansweredCount,
    timeTaken: attempt.timeTaken,
    startTime: attempt.startTime,
    submittedAt: attempt.submittedAt,
    breakdown,
  };
};

const getHistory = async (req, res, next) => {
  try {
    const attempts = await Attempt.find({
      userId: req.user._id,
      status: 'SUBMITTED',
    })
      .sort({ submittedAt: -1 })
      .lean();

    const total = attempts.length;
    const history = attempts.map((attempt, index) => ({
      attemptId: attempt._id,
      attemptNumber: total - index,
      totalQuestions: attempt.questions.length,
      score: attempt.score,
      correctCount: attempt.correctCount,
      wrongCount: attempt.wrongCount,
      unansweredCount: attempt.unansweredCount,
      timeTaken: attempt.timeTaken,
      startTime: attempt.startTime,
      submittedAt: attempt.submittedAt,
    }));

    return res.status(200).json({ history });
  } catch (error) {
    return next(error);
  }
};

const getResultByAttemptId = async (req, res, next) => {
  try {
    const { attemptId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(attemptId)) {
      return res.status(400).json({ message: 'Invalid attempt ID' });
    }

    const attempt = await Attempt.findById(attemptId).lean();
    if (!attempt) {
      return res.status(404).json({ message: 'Test attempt not found' });
    }

    if (attempt.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to view this test result' });
    }

    if (attempt.status !== 'SUBMITTED') {
      return res.status(400).json({ message: 'Test attempt has not been submitted yet' });
    }

    const questions = await Question.find({ _id: { $in: attempt.questions } })
      .select('_id questionText options +correctAnswer')
      .lean();

    return res.status(200).json({
      result: buildResultPayload(attempt, questions),
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  buildResultPayload,
  normalizeAnswersObject,
  getHistory,
  getResultByAttemptId,
};
