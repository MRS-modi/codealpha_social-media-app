// frontend/js/app.js
const API_BASE = 'http://localhost:5000/api';

const token = localStorage.getItem('token');
const currentUser = JSON.parse(localStorage.getItem('user'));

if (!token || !currentUser) {
  window.location.href = 'login.html';
}

let allPosts = []; // Local cache for live searching
let bookmarkedPostIds = new Set();

// Profile Setup
document.getElementById('user-display').innerText = currentUser.username;
document.getElementById('sidebar-username').innerText = `@${currentUser.username}`;
document.getElementById('sidebar-email').innerText = currentUser.email;

const initial = currentUser.username.charAt(0).toUpperCase();
document.getElementById('nav-avatar').innerText = initial;
document.getElementById('sidebar-avatar').innerText = initial;

function showToast(msg) {
  const t = document.getElementById('toast');
  t.innerText = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

function timeAgo(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now - date) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function addEmoji(emoji) {
  const textarea = document.getElementById('post-content');
  textarea.value += emoji;
}

document.getElementById('logout-btn').addEventListener('click', () => {
  localStorage.clear();
  window.location.href = 'login.html';
});

// Fetch All Posts
async function loadPosts() {
  try {
    const res = await fetch(`${API_BASE}/posts`);
    allPosts = await res.json();

    document.getElementById('user-post-count').innerText = allPosts.filter(p => p.author?._id === currentUser._id).length;
    renderPosts(allPosts);
  } catch (err) {
    document.getElementById('posts-container').innerHTML = '<p style="color: red; text-align:center;">Failed to load feed stream.</p>';
  }
}

// Render Posts List
function renderPosts(postsToRender) {
  const container = document.getElementById('posts-container');

  if (postsToRender.length === 0) {
    container.innerHTML = `
      <div class="card" style="text-align: center; color: var(--text-sub);">
        No matching posts found. ✨
      </div>`;
    return;
  }

  container.innerHTML = postsToRender.map(post => {
    const isLiked = post.likes.includes(currentUser._id);
    const isBookmarked = bookmarkedPostIds.has(post._id);
    const isMyPost = post.author?._id === currentUser._id;
    const userInitial = post.author?.username ? post.author.username.charAt(0).toUpperCase() : '?';

    return `
      <div class="card" id="post-${post._id}">
        <div class="post-header">
          <div class="post-user">
            <div class="avatar">${userInitial}</div>
            <div>
              <div style="font-weight: 700; font-size: 0.95rem;">
                @${post.author?.username || 'Member'}
                ${isMyPost ? '<span class="badge-tag">YOU</span>' : ''}
              </div>
              <div style="font-size: 0.75rem; color: var(--text-sub);">${timeAgo(post.createdAt)}</div>
            </div>
          </div>
          ${!isMyPost ? `
            <button class="action-chip" style="padding: 4px 12px;" onclick="followUser('${post.author?._id}')">
              <i class="ri-user-follow-line"></i> Follow
            </button>
          ` : ''}
        </div>

        <div class="post-body">${post.content}</div>

        ${post.image ? `<img src="${post.image}" class="post-media" loading="lazy" />` : ''}

        <div class="post-actions">
          <button class="action-chip ${isLiked ? 'liked' : ''}" onclick="likePost('${post._id}')">
            <i class="${isLiked ? 'ri-heart-fill' : 'ri-heart-line'}"></i>
            <span>${post.likes.length} Likes</span>
          </button>
          <button class="action-chip" onclick="toggleComments('${post._id}')">
            <i class="ri-chat-3-line"></i>
            <span>Comments</span>
          </button>
          <button class="action-chip ${isBookmarked ? 'bookmarked' : ''}" onclick="toggleBookmark('${post._id}')">
            <i class="${isBookmarked ? 'ri-bookmark-fill' : 'ri-bookmark-line'}"></i>
          </button>
        </div>

        <div class="comments-drawer" id="comments-drawer-${post._id}">
          <div class="comment-input-row">
            <input type="text" id="comment-input-${post._id}" placeholder="Write a comment..." />
            <button class="glow-btn" style="padding: 8px 16px; font-size:0.8rem;" onclick="addComment('${post._id}')">Reply</button>
          </div>
          <div id="comments-list-${post._id}"></div>
        </div>
      </div>
    `;
  }).join('');
}

// Live Filter Posts by Search Input
function filterPosts() {
  const query = document.getElementById('search-input').value.toLowerCase();
  const filtered = allPosts.filter(p => 
    p.content.toLowerCase().includes(query) || 
    p.author?.username.toLowerCase().includes(query)
  );
  renderPosts(filtered);
}

// Toggle Bookmark
function toggleBookmark(postId) {
  if (bookmarkedPostIds.has(postId)) {
    bookmarkedPostIds.delete(postId);
    showToast('Removed from Saved Posts');
  } else {
    bookmarkedPostIds.add(postId);
    showToast('📌 Post saved to bookmarks!');
  }
  renderPosts(allPosts);
}

// Publish Post
document.getElementById('submit-post-btn').addEventListener('click', async () => {
  const content = document.getElementById('post-content').value;
  const image = document.getElementById('post-image').value;

  if (!content.trim()) return showToast('Please enter post text!');

  try {
    const res = await fetch(`${API_BASE}/posts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ content, image }),
    });

    if (res.ok) {
      document.getElementById('post-content').value = '';
      document.getElementById('post-image').value = '';
      showToast('✨ Post shared successfully!');
      loadPosts();
    }
  } catch (err) {
    showToast('Failed to post');
  }
});

// Like Post
async function likePost(postId) {
  try {
    const res = await fetch(`${API_BASE}/posts/${postId}/like`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    showToast(data.message);
    loadPosts();
  } catch (err) {
    showToast('Error liking post');
  }
}

// Follow User
async function followUser(userId) {
  try {
    const res = await fetch(`${API_BASE}/users/${userId}/follow`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    showToast(data.message);
  } catch (err) {
    showToast('Error following user');
  }
}

// Comments
async function toggleComments(postId) {
  const drawer = document.getElementById(`comments-drawer-${postId}`);
  drawer.classList.toggle('show');

  if (drawer.classList.contains('show')) {
    fetchComments(postId);
  }
}

async function fetchComments(postId) {
  const list = document.getElementById(`comments-list-${postId}`);
  try {
    const res = await fetch(`${API_BASE}/comments/${postId}`);
    const comments = await res.json();

    if (comments.length === 0) {
      list.innerHTML = '<p style="font-size:0.8rem; color:var(--text-sub);">No comments yet.</p>';
      return;
    }

    list.innerHTML = comments.map(c => `
      <div style="font-size:0.85rem; padding: 6px 0; border-bottom:1px solid var(--card-border);">
        <strong style="color:#a855f7;">@${c.author?.username || 'User'}:</strong> ${c.content}
      </div>
    `).join('');
  } catch (err) {
    list.innerHTML = '<p style="font-size:0.8rem; color:red;">Failed to load comments.</p>';
  }
}

async function addComment(postId) {
  const input = document.getElementById(`comment-input-${postId}`);
  if (!input.value.trim()) return;

  try {
    await fetch(`${API_BASE}/comments/${postId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ content: input.value })
    });
    input.value = '';
    showToast('Comment added');
    fetchComments(postId);
  } catch (err) {
    showToast('Failed to add comment');
  }
}

loadPosts();