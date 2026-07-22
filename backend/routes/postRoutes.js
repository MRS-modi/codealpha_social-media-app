// backend/routes/postRoutes.js
const express = require('express');
const router = express.Router();
const { createPost, getAllPosts, likeUnlikePost } = require('../controllers/postController');
const { protect } = require('../middleware/authMiddleware');

router.route('/')
  .get(getAllPosts)
  .post(protect, createPost);

router.put('/:id/like', protect, likeUnlikePost);

module.exports = router;