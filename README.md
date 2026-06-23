# Marginalia — A Blog Platform with Comments

A complete full-stack blogging platform: users can register, log in, write and
manage blog posts, and leave threaded comments on each other's posts.

- **Backend:** Node.js + Express REST API, JWT authentication, SQLite database
  (via Node's built-in `node:sqlite` — no native compilation or external
  database server required)
- **Frontend:** React (Vite), React Router, plain CSS with a custom design
  system (no UI framework dependency)

```
blog-platform/
├── backend/     REST API server
└── frontend/    React single-page app
```

## Features

- **Auth:** register, log in, JWT-based sessions, profile editing (bio, avatar
  color)
- **Posts:** create, edit, delete, publish/draft, tags, auto-generated URL
  slugs, search by keyword or tag, pagination
- **Comments:** threaded/nested replies, edit, delete (by the comment's
  author or the post's author)
- **Likes:** like/unlike a post
- **Security:** password hashing (bcrypt), JWT auth middleware, input
  validation, rate limiting on auth routes

## Requirements

- **Node.js 22.5 or later** (the backend uses the built-in `node:sqlite`
  module, which requires Node 22.5+; check your version with `node -v`)

No other software (no Postgres, MySQL, Docker, etc.) is required — the
database is a single SQLite file created automatically the first time you run
the server.

## Quick start

Open two terminal windows/tabs — one for the backend, one for the frontend.

### 1. Backend

```bash
cd backend
npm install
npm run seed     # optional: creates demo users/posts/comments
npm start
```

The API will run at `http://localhost:5000`. You should see:

```
Blog Platform API listening on http://localhost:5000
```

A `.env` file is already included with development defaults. For real-world
deployment, change `JWT_SECRET` to a long random string.

### 2. Frontend

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

The app will run at `http://localhost:5173` and is already configured to
proxy `/api` requests to the backend at port 5000 (see `vite.config.js`).

Open `http://localhost:5173` in your browser.

### Demo accounts

If you ran `npm run seed`, you can log in immediately with:

| Email                | Password      |
|-----------------------|---------------|
| alice@example.com    | password123   |
| bob@example.com      | password123   |

Or just click "Sign up" to create your own account.

## Project structure

### Backend (`/backend`)

```
backend/
├── server.js              Express app entry point
├── config/
│   ├── db.js               SQLite connection + schema (auto-creates tables)
│   └── seed.js             Demo data seeder
├── middleware/
│   ├── auth.js             JWT verification (requireAuth / optionalAuth)
│   └── errorHandler.js     Centralized error responses
├── models/
│   ├── User.js
│   ├── Post.js
│   └── Comment.js
└── routes/
    ├── auth.js              /api/auth/*
    ├── posts.js              /api/posts/*
    └── comments.js           /api/posts/:postId/comments, /api/posts/comments/:id
```

### Frontend (`/frontend`)

```
frontend/src/
├── api/client.js            Fetch wrapper + typed API calls
├── context/AuthContext.jsx  Auth state (user, login, register, logout)
├── components/              Navbar, PostCard, Comment, CommentSection, etc.
├── pages/                   HomePage, PostPage, LoginPage, RegisterPage,
│                            PostEditorPage, MyPostsPage, ProfilePage
└── App.jsx                  Routes
```

## API reference

All endpoints are prefixed with `/api`.

| Method | Endpoint                     | Auth      | Description                          |
|--------|-------------------------------|-----------|---------------------------------------|
| POST   | `/auth/register`              | —         | Create an account                     |
| POST   | `/auth/login`                 | —         | Log in, returns a JWT                 |
| GET    | `/auth/me`                    | required  | Get the current user                  |
| PUT    | `/auth/profile`                | required  | Update bio / avatar color             |
| GET    | `/posts`                       | optional  | List published posts (search, tag, pagination) |
| GET    | `/posts/mine`                  | required  | List your own posts (incl. drafts)    |
| GET    | `/posts/:slug`                 | optional  | Get a single post by slug             |
| POST   | `/posts`                       | required  | Create a post                         |
| PUT    | `/posts/:id`                   | required  | Edit your own post                    |
| DELETE | `/posts/:id`                   | required  | Delete your own post                  |
| POST   | `/posts/:id/like`              | required  | Toggle like on a post                 |
| GET    | `/posts/:postId/comments`      | —         | List comments (nested) for a post     |
| POST   | `/posts/:postId/comments`      | required  | Add a comment or reply                |
| PUT    | `/posts/comments/:id`          | required  | Edit your own comment                 |
| DELETE | `/posts/comments/:id`          | required  | Delete a comment (own, or on your post)|

Auth uses a `Bearer <token>` header. Tokens are issued on register/login and
expire after 7 days by default (`JWT_EXPIRES_IN` in `.env`).

## Notes on the database

The backend uses Node's built-in `node:sqlite` module (stable since Node 22.5,
marked experimental but fully functional) instead of a third-party SQLite
driver. This means **zero native dependencies** — `npm install` never needs
to compile anything, so it works the same on every machine and OS without
build tools.

The database file lives at `backend/data/blog.sqlite3` and is created
automatically on first run. Delete that file (and its `-wal`/`-shm`
companions) to start with a completely empty database.

## Resetting the demo data

```bash
cd backend
rm -rf data
npm run seed
```

## Building for production

The frontend can be built to static files:

```bash
cd frontend
npm run build
```

This outputs to `frontend/dist/`, which can be served by any static file
host. Point your production frontend's API calls at your deployed backend URL
(update the `API_BASE` logic in `src/api/client.js` or set up a reverse proxy
the same way the Vite dev server does).

The backend can be run with a process manager like `pm2` or inside a simple
Docker container — it's a standard Express app with no special requirements.
Remember to set a strong, random `JWT_SECRET` in production.
