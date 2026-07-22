// backend/routes/userRoutes.js
const express = require('express');
const router = express.Router();
const { getUserProfile, followUnfollowUser } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

router.get('/:id', getUserProfile);
router.put('/:id/follow', protect, followUnfollowUser);

module.exports = router;