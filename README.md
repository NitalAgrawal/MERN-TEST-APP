# Mini Online Test Application (MERN Stack)

A full-stack online assessment application built with MongoDB, Express.js, React (Vite), and Node.js.

## Features

- **Authentication & Role-Based Access**: JWT authentication with `bcryptjs` password hashing and `user` / `admin` roles.
- **Secure 10-Question Test**: Loads 10 random MCQs from MongoDB, displays one question at a time, supports Next/Previous and direct 1–10 navigation, and tracks answered vs. unanswered states.
- **Zero Answer Exposure Before Submission**: Correct answers are excluded from all test-taking API responses and frontend state; grading happens exclusively on the backend.
- **Persistent 10-Minute Timer**: Start and expiry timestamps are stored in MongoDB so the countdown persists across refreshes and browser restarts, with automatic submission at timeout.
- **Atomic Submission & Results**: Prevents duplicate or expired submissions, evaluates scores server-side, and shows a full per-question answer breakdown.
- **Test History**: Displays each user's completed attempts sorted newest first.
- **Admin Dashboard**: Protected question management (add, edit, delete, view) accessible only to admin users.

## Project Structure

```text
mini-online-test-app/
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/generateToken.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js (v18+ recommended)
- MongoDB (local instance or MongoDB Atlas connection string)

## Setup & Installation

### 1. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in `backend/` based on `backend/.env.example`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/mini-online-test-app
JWT_SECRET=replace_with_a_strong_random_secret_key
CLIENT_URL=http://localhost:5173
```

Start the backend server:

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

### 2. Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env` file in `frontend/` based on `frontend/.env.example`:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend development server:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

## Creating the First Admin Account

Public signup always creates accounts with the `user` role. To promote your first admin user:

1. Register a normal account through the **Sign Up** page (e.g., `admin@example.com`).
2. Promote that user in MongoDB using `mongosh`:

```javascript
use mini-online-test-app
db.users.updateOne(
  { email: "admin@example.com" },
  { $set: { role: "admin" } }
)
```

Or run this one-line Node command from inside `backend/` (with `.env` configured):

```bash
node -e "require('dotenv').config(); const mongoose = require('mongoose'); const User = require('./models/User'); mongoose.connect(process.env.MONGO_URI).then(async () => { await User.updateOne({ email: 'admin@example.com' }, { $set: { role: 'admin' } }); console.log('Admin role granted'); process.exit(0); });"
```

3. Refresh or log in again to access the **Admin** dashboard and add at least 10 questions so users can start tests.

## API Endpoints

- **Auth**: `POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/me`
- **Test**: `POST /api/test/start`, `GET /api/test/active`, `GET /api/test/questions`, `PUT /api/test/answer`, `POST /api/test/submit`
- **Results**: `GET /api/results/history`, `GET /api/results/:attemptId`
- **Admin Questions**: `POST /api/admin/questions`, `GET /api/admin/questions`, `PUT /api/admin/questions/:id`, `DELETE /api/admin/questions/:id`
