// Suppress the experimental SQLite warning printed by node:sqlite
process.removeAllListeners('warning');
process.on('warning', (warning) => {
  if (warning.name === 'ExperimentalWarning' && /SQLite/i.test(warning.message)) return;
  console.warn(warning);
});

require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/posts');
const commentRoutes = require('./routes/comments');
const { notFound, errorHandler } = require('./middleware/errorHandler');

// initialize DB (creates tables if they don't exist)
require('./config/db');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// simple request logger
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl}`);
  next();
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Blog Platform API is running.' });
});

app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
// comment routes are mounted under /api/posts too (for nested :postId/comments)
// and also expose /api/posts/comments/:id for update/delete
app.use('/api/posts', commentRoutes);

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Blog Platform API listening on http://localhost:${PORT}`);
});
