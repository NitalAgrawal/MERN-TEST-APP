const express = require('express');
const {
  createQuestion,
  getAllQuestions,
  updateQuestion,
  deleteQuestion,
} = require('../controllers/questionController');
const protect = require('../middleware/authMiddleware');
const adminOnly = require('../middleware/adminMiddleware');

const router = express.Router();

router.use(protect, adminOnly);

router.post('/', createQuestion);
router.get('/', getAllQuestions);
router.put('/:id', updateQuestion);
router.delete('/:id', deleteQuestion);

module.exports = router;
