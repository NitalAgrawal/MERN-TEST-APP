const express = require('express');
const {
  getHistory,
  getResultByAttemptId,
} = require('../controllers/resultController');
const protect = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/history', getHistory);
router.get('/:attemptId', getResultByAttemptId);

module.exports = router;
