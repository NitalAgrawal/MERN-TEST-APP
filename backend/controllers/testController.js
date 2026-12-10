const mongoose = require('mongoose');
const Attempt = require('../models/Attempt');
const Question = require('../models/Question');
const { buildResultPayload, normalizeAnswersObject } = require('./resultController');

const TEST_DURATION_MS = 10 * 60 * 1000;
const REQUIRED_QUESTION_COUNT = 10;
const SUBMIT_GRACE_MS = 3000;

const loadSafeQuestionsInOrder = async (questionIds) => {
  const docs = await Question.find({ _id: { $in: questionIds } })
    .select('_id questionText options')
    .lean();

  const byId = new Map(docs.map((q) => [q._id.toString(), q]));

  return questionIds
    .map((id) => byId.get(id.toString()))
    .filter(Boolean)
    .map((q) => ({
      _id: q._id,
      questionText: q.questionText,
      options: q.options,
    }));
};

const formatActiveAttemptPayload = (attempt, questions, now) => {
  const remainingSeconds = Math.max(
    0,
    Math.ceil((attempt.expiryTime.getTime() - now.getTime()) / 1000)
  );

  return {
    attemptId: attempt._id,
    startTime: attempt.startTime,
    expiryTime: attempt.expiryTime,
    serverTime: now,
    remainingSeconds,
    questions,
    answers: normalizeAnswersObject(attempt.answers),
  };
};

const evaluateAndFinalizeAttempt = async (
  attempt,
  candidateAnswers,
  submittedAtDate,
  minExpiryDate
) => {
  const questions = await Question.find({ _id: { $in: attempt.questions } })
    .select('_id questionText options +correctAnswer')
    .lean();

  const questionMap = new Map(questions.map((q) => [q._id.toString(), q]));
  const sanitizedAnswers = {};
  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;

  for (const qId of attempt.questions) {
    const idStr = qId.toString();
    const question = questionMap.get(idStr);
    const chosen = candidateAnswers && typeof candidateAnswers[idStr] === 'string'
      ? candidateAnswers[idStr]
      : null;

    if (question && chosen && question.options.includes(chosen)) {
      sanitizedAnswers[idStr] = chosen;
      if (chosen === question.correctAnswer) {
        correctCount += 1;
      } else {
        wrongCount += 1;
      }
    } else {
      unansweredCount += 1;
    }
  }

  const elapsedSec = Math.round(
    (submittedAtDate.getTime() - attempt.startTime.getTime()) / 1000
  );
  const maxSec = Math.round(TEST_DURATION_MS / 1000);
  const timeTaken = Math.min(maxSec, Math.max(0, elapsedSec));

  const updated = await Attempt.findOneAndUpdate(
    {
      _id: attempt._id,
      userId: attempt.userId,
      status: 'IN_PROGRESS',
      expiryTime: { $gte: minExpiryDate },
    },
    {
      $set: {
        answers: sanitizedAnswers,
        status: 'SUBMITTED',
        submittedAt: submittedAtDate,
        timeTaken,
        score: correctCount,
        correctCount,
        wrongCount,
        unansweredCount,
      },
    },
    { new: true }
  ).lean();

  return { updated, questions };
};

const finalizeExpiredAttempt = async (attempt) => {
  const savedAnswers = normalizeAnswersObject(attempt.answers);
  const { updated } = await evaluateAndFinalizeAttempt(
    attempt,
    savedAnswers,
    attempt.expiryTime,
    new Date(0)
  );
  return updated;
};

const startTest = async (req, res, next) => {
  try {
    const now = new Date();
    const existing = await Attempt.findOne({
      userId: req.user._id,
      status: 'IN_PROGRESS',
    });

    if (existing) {
      if (now < existing.expiryTime) {
        const questions = await loadSafeQuestionsInOrder(existing.questions);
        return res.status(200).json(formatActiveAttemptPayload(existing, questions, now));
      }
      await finalizeExpiredAttempt(existing);
    }

    const sampled = await Question.aggregate([
      { $sample: { size: REQUIRED_QUESTION_COUNT } },
      { $project: { _id: 1, questionText: 1, options: 1 } },
    ]);

    if (sampled.length < REQUIRED_QUESTION_COUNT) {
      return res.status(400).json({
        message: `At least ${REQUIRED_QUESTION_COUNT} questions are required in the database to start a test.`,
      });
    }

    const startTime = new Date();
    const expiryTime = new Date(startTime.getTime() + TEST_DURATION_MS);

    let attempt;
    try {
      attempt = await Attempt.create({
        userId: req.user._id,
        questions: sampled.map((q) => q._id),
        answers: {},
        startTime,
        expiryTime,
        status: 'IN_PROGRESS',
      });
    } catch (err) {
      if (err.code === 11000) {
        const concurrentAttempt = await Attempt.findOne({
          userId: req.user._id,
          status: 'IN_PROGRESS',
        });
        if (concurrentAttempt) {
          const questions = await loadSafeQuestionsInOrder(concurrentAttempt.questions);
          return res
            .status(200)
            .json(formatActiveAttemptPayload(concurrentAttempt, questions, new Date()));
        }
      }
      throw err;
    }

    return res.status(201).json(formatActiveAttemptPayload(attempt, sampled, startTime));
  } catch (error) {
    return next(error);
  }
};

const getActiveTest = async (req, res, next) => {
  try {
    const now = new Date();
    const attempt = await Attempt.findOne({
      userId: req.user._id,
      status: 'IN_PROGRESS',
    });

    if (!attempt) {
      return res.status(200).json({ active: false });
    }

    if (now >= attempt.expiryTime) {
      const finalized = await finalizeExpiredAttempt(attempt);
      return res.status(200).json({
        active: false,
        expiredAttemptId: finalized ? finalized._id : attempt._id,
        message: 'Your previous test time expired and the attempt was automatically submitted.',
      });
    }

    const questions = await loadSafeQuestionsInOrder(attempt.questions);
    return res.status(200).json({
      active: true,
      ...formatActiveAttemptPayload(attempt, questions, now),
    });
  } catch (error) {
    return next(error);
  }
};

const getTestQuestions = async (req, res, next) => {
  try {
    const now = new Date();
    const attempt = await Attempt.findOne({
      userId: req.user._id,
      status: 'IN_PROGRESS',
    });

    if (!attempt) {
      return res.status(404).json({ message: 'No active test attempt found' });
    }

    if (now >= attempt.expiryTime) {
      await finalizeExpiredAttempt(attempt);
      return res.status(400).json({
        message: 'Test attempt has expired',
        expired: true,
        attemptId: attempt._id,
      });
    }

    const questions = await loadSafeQuestionsInOrder(attempt.questions);
    return res.status(200).json(formatActiveAttemptPayload(attempt, questions, now));
  } catch (error) {
    return next(error);
  }
};

const saveAnswer = async (req, res, next) => {
  try {
    const { attemptId, questionId, selectedOption } = req.body;

    if (
      !mongoose.Types.ObjectId.isValid(attemptId) ||
      !mongoose.Types.ObjectId.isValid(questionId) ||
      typeof selectedOption !== 'string'
    ) {
      return res.status(400).json({ message: 'Invalid answer payload' });
    }

    const now = new Date();
    const attempt = await Attempt.findOne({
      _id: attemptId,
      userId: req.user._id,
    });

    if (!attempt) {
      return res.status(404).json({ message: 'Test attempt not found' });
    }

    if (attempt.status !== 'IN_PROGRESS') {
      return res.status(400).json({ message: 'Test has already been submitted' });
    }

    if (now > attempt.expiryTime) {
      await finalizeExpiredAttempt(attempt);
      return res.status(400).json({
        message: 'Test time has expired. You can no longer answer questions.',
        expired: true,
        attemptId: attempt._id,
      });
    }

    const belongsToAttempt = attempt.questions.some(
      (id) => id.toString() === questionId
    );
    if (!belongsToAttempt) {
      return res.status(400).json({ message: 'Question does not belong to this attempt' });
    }

    const question = await Question.findById(questionId).select('options').lean();
    if (!question || !question.options.includes(selectedOption)) {
      return res.status(400).json({ message: 'Invalid option selected' });
    }

    const updated = await Attempt.findOneAndUpdate(
      {
        _id: attemptId,
        userId: req.user._id,
        status: 'IN_PROGRESS',
        expiryTime: { $gte: now },
      },
      {
        $set: { [`answers.${questionId}`]: selectedOption },
      },
      { new: true }
    );

    if (!updated) {
      return res.status(400).json({ message: 'Unable to save answer because test is no longer active' });
    }

    return res.status(200).json({ message: 'Answer saved' });
  } catch (error) {
    return next(error);
  }
};

const submitTest = async (req, res, next) => {
  try {
    const { attemptId, answers } = req.body;

    if (!mongoose.Types.ObjectId.isValid(attemptId)) {
      return res.status(400).json({ message: 'Valid attemptId is required' });
    }

    const attempt = await Attempt.findById(attemptId);
    if (!attempt) {
      return res.status(404).json({ message: 'Test attempt not found' });
    }

    if (attempt.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to submit this test attempt' });
    }

    if (attempt.status !== 'IN_PROGRESS') {
      return res.status(400).json({ message: 'This test attempt has already been submitted' });
    }

    const now = new Date();
    if (now.getTime() > attempt.expiryTime.getTime() + SUBMIT_GRACE_MS) {
      await finalizeExpiredAttempt(attempt);
      return res.status(400).json({
        message: 'Test attempt has expired and can no longer be submitted',
        expired: true,
        attemptId: attempt._id,
      });
    }

    const savedAnswers = normalizeAnswersObject(attempt.answers);
    const bodyAnswers =
      answers && typeof answers === 'object' && !Array.isArray(answers) ? answers : {};
    const mergedAnswers = { ...savedAnswers, ...bodyAnswers };

    const submittedAt = now > attempt.expiryTime ? attempt.expiryTime : now;
    const minExpiryDate = new Date(now.getTime() - SUBMIT_GRACE_MS);

    const { updated, questions } = await evaluateAndFinalizeAttempt(
      attempt,
      mergedAnswers,
      submittedAt,
      minExpiryDate
    );

    if (!updated) {
      return res.status(400).json({
        message: 'Test attempt has already been submitted or has expired',
      });
    }

    return res.status(200).json({
      message: 'Test submitted successfully',
      result: buildResultPayload(updated, questions),
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  startTest,
  getActiveTest,
  getTestQuestions,
  saveAnswer,
  submitTest,
};
