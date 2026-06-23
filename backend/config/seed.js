require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./db');
const UserModel = require('../models/User');
const PostModel = require('../models/Post');
const CommentModel = require('../models/Comment');

function seed() {
  const existing = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  if (existing.count > 0) {
    console.log('Database already has data. Skipping seed. Delete data/blog.sqlite3 to reseed.');
    return;
  }

  console.log('Seeding database with demo data...');

  const alice = UserModel.create({
    username: 'alice',
    email: 'alice@example.com',
    passwordHash: bcrypt.hashSync('password123', 10),
    avatarColor: '#6366f1'
  });

  const bob = UserModel.create({
    username: 'bob',
    email: 'bob@example.com',
    passwordHash: bcrypt.hashSync('password123', 10),
    avatarColor: '#ec4899'
  });

  const post1 = PostModel.create({
    title: 'Getting Started with Full-Stack Development',
    content: `Full-stack development means working on both the frontend and backend of an application.

In this post we'll cover the basics: setting up a REST API with Express, connecting it to a database, and building a React frontend that talks to it over HTTP. We'll also cover authentication with JSON Web Tokens, so users can register, log in, and manage their own content securely.

The key idea is separation of concerns: your backend exposes a clean set of API endpoints, and your frontend consumes them. This makes it easy to evolve each side independently, and even build other clients (like a mobile app) on top of the same API later.`,
    excerpt: 'An introduction to building web apps with a REST API backend and a React frontend.',
    tags: 'webdev,fullstack,tutorial',
    authorId: alice.id,
    published: true
  });

  const post2 = PostModel.create({
    title: 'Why I Switched to SQLite for Side Projects',
    content: `SQLite gets a bad reputation for "not being a real database," but for small to medium projects it's fantastic.

There's no separate server process to manage, the entire database lives in a single file, and it's blazing fast for read-heavy workloads like a blog. With libraries like better-sqlite3, you get a fully synchronous API that's simple to reason about, with no callback or async complexity for simple queries.

When your project grows, migrating to Postgres or MySQL is straightforward since the SQL dialect is similar enough for most CRUD operations.`,
    excerpt: 'A practical look at when SQLite is the right choice for your project.',
    tags: 'sqlite,database,backend',
    authorId: bob.id,
    published: true
  });

  const post3 = PostModel.create({
    title: 'Designing a Comment System with Nested Replies',
    content: `Comment systems seem simple until you need threading. Here's how I modeled it:

Each comment has an optional parent_id pointing to another comment. Top-level comments have a null parent_id. When rendering, you fetch all comments for a post and build a tree in memory, rather than doing recursive SQL queries.

This keeps the database schema simple while still giving you unlimited nesting depth on the frontend. For most blogs, limiting the UI to 2-3 levels of visual indentation keeps things readable even if the data model allows infinite nesting.`,
    excerpt: 'How nested comment threading works under the hood, and why a flat schema is enough.',
    tags: 'comments,database,design',
    authorId: alice.id,
    published: true
  });

  const c1 = CommentModel.create({
    content: 'Great writeup! This really clarified how JWT auth fits into the picture.',
    postId: post1.id,
    authorId: bob.id,
    parentId: null
  });

  CommentModel.create({
    content: 'Thanks Bob! Glad it was useful.',
    postId: post1.id,
    authorId: alice.id,
    parentId: c1.id
  });

  CommentModel.create({
    content: 'Completely agree about better-sqlite3, the synchronous API is so much easier to reason about.',
    postId: post2.id,
    authorId: alice.id,
    parentId: null
  });

  CommentModel.create({
    content: 'The tree-building-in-memory approach is so much simpler than recursive CTEs. Nice post!',
    postId: post3.id,
    authorId: bob.id,
    parentId: null
  });

  console.log('Seed complete!');
  console.log('Demo accounts:');
  console.log('  alice@example.com / password123');
  console.log('  bob@example.com / password123');
}

seed();
