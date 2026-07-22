// backend/controllers/postController.js
const Post = require('../models/Post');

// @desc    Create a new post
// @route   POST /api/posts
const createPost = async (req, res) => {
  try {
    const { content, image } = req.body;
    const post = await Post.create({
      author: req.user.id,
      content,
      image: image || '',
    });
    
    const populatedPost = await post.populate('author', 'username avatar');
    res.status(201).json(populatedPost);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all feed posts
// @route   GET /api/posts
const getAllPosts = async (req, res) => {
  try {
    const posts = await Post.find()
      .populate('author', 'username avatar')
      .sort({ createdAt: -1 });
    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Like or Unlike a post
// @route   PUT /api/posts/:id/like
const likeUnlikePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const userId = req.user.id;
    const isLiked = post.likes.includes(userId);

    if (isLiked) {
      // Unlike
      post.likes.pull(userId);
      await post.save();
      res.json({ message: 'Post unliked', likesCount: post.likes.length });
    } else {
      // Like
      post.likes.push(userId);
      await post.save();
      res.json({ message: 'Post liked', likesCount: post.likes.length });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createPost, getAllPosts, likeUnlikePost };