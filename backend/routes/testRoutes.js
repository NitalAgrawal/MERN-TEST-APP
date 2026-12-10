const express = require('express');
const {
  startTest,
  getActiveTest,
  getTestQuestions,
  saveAnswer,
  submitTest,
} = require('../controllers/testController');
const protect = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/start', startTest);
router.get('/active', getActiveTest);
router.get('/questions', getTestQuestions);
router.put('/answer', saveAnswer);
router.post('/submit', submitTest);

module.exports = router;
