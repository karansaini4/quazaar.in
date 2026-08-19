const express = require('express');
const { signup, login } = require('../controllers/authController');
const authMiddleware = require('../middlewares/authMiddleware');
const router = express.Router();


router.post('/signup', signup);
router.post('/login', login);


router.get('/protected', authMiddleware, (req, res) => {
  res.status(200).json({ success: true, message: 'You are authenticated!' });
});

module.exports = router;
