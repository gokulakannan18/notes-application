# Notes Application

A full-stack Notes, To-Do Checklist, Reminders, and Collaboration web application built with **HTML**, **CSS**, **vanilla JavaScript**, **Node.js**, **Express**, **MongoDB**, and **Mongoose**.

---

## Features

- **Authentication & Password Recovery**
  - Email/password registration and login (`bcryptjs` + `express-session` with `connect-mongo` session store).
  - Google OAuth 2.0 login (`passport-google-oauth20`).
  - Forgot-password & reset-password email flow via Nodemailer.
- **Notes & Auto-Save**
  - Create, edit, delete, pin, favorite, archive/restore, and search notes.
  - Debounced **Auto-Save** (1.5 seconds) automatically creates new notes and updates existing notes with `"Saving..."`, `"Saved ✓"`, and `"Save failed"` indicators without overwriting attachments or reminders.
- **To-Do Lists / Checklists & Daily Tasks**
  - Add, edit, delete, and check/uncheck tasks inside any note (with strikethrough on completed tasks).
  - Real-time task completion counts and progress bars on both the editor form and note cards.
  - Individual task updates auto-save directly to MongoDB.
  - **Daily Tasks** view aggregates tasks scheduled for a selected date across all active notes.
- **Categories, Folders & Tags**
  - Create and delete custom categories and folders from the sidebar with confirmation popups.
  - Filter notes by All Notes, Favorites, Pinned, Archived, Category, Folder, or search text (including title, description, category, tags, and checklist items).
- **Reminders & Email Notifications**
  - Schedule reminders with date and time validation.
  - In-app browser notification popups when logged in, plus a **Reminders** dashboard with **All**, **Upcoming**, **Overdue**, and **Completed** filters.
  - Completed reminders persist in MongoDB (`isReminderCompleted`) and are only removed permanently when deleted.
  - Background server scheduler (`backend/services/reminderScheduler.js`) sends reminder emails to the reminder owner's registered email via Nodemailer—even when logged out—while preventing duplicate emails (`reminderEmailSent`).
- **File Attachments**
  - Upload multiple files (`JPG`, `JPEG`, `PNG`, `WEBP`, `PDF`, `DOC`, `DOCX`, `TXT`, up to **10 MB** per file) via file picker or drag-and-drop using **Multer**.
  - Inline image previews (thumbnail + full-size lightbox modal), file type/size display, view, download, and delete support.
  - Files are stored outside static frontend assets in `backend/uploads/` and served only through authenticated API endpoints.
- **Note Sharing & Permissions**
  - Share notes with registered users via email or via revocable secure share links (`?share=<token>`).
  - Supports **Viewer** (read-only) and **Editor** (collaborative editing) permissions.
  - Note owners can update collaborator roles, revoke individual user access, or revoke share links while preserving reminder ownership.
- **UI & Theme**
  - Responsive layout for desktop, tablet, and mobile.
  - Light Mode and Dark Mode toggle persisted in `localStorage`.

---

## Tech Stack

- **Frontend:** HTML, CSS, Vanilla JavaScript
- **Backend:** Node.js, Express 5, Multer, Nodemailer, Passport (`passport-google-oauth20`), `express-session`, `connect-mongo`, `bcryptjs`
- **Database:** MongoDB, Mongoose

---

## Project Structure

```text
Notes application/
├── .gitignore
├── backend/
│   ├── config/
│   │   ├── mailer.js              # Nodemailer Gmail transporter
│   │   └── passport.js            # Google OAuth 2.0 strategy
│   ├── middleware/
│   │   ├── authMiddleware.js      # Session authentication guard
│   │   └── uploadMiddleware.js    # Multer storage, size limit & type validation
│   ├── models/
│   │   ├── Category.js
│   │   ├── Folder.js
│   │   ├── Note.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js          # Auth, Google OAuth & password reset routes
│   │   ├── categoryRoutes.js      # Category CRUD routes
│   │   ├── folderRoutes.js        # Folder CRUD routes
│   │   └── noteRoutes.js          # Notes, checklists, attachments & sharing routes
│   ├── services/
│   │   └── reminderScheduler.js   # Background reminder email scheduler
│   ├── uploads/                   # Uploaded attachments (gitignored, created at runtime)
│   ├── package.json
│   └── server.js                  # Express app, session store & MongoDB startup
└── frontend/
    ├── css/
    │   └── style.css
    ├── js/
    │   ├── auth.js                # Login, register & password reset client logic
    │   └── script.js              # Main app UI, auto-save, checklists, reminders, sharing
    ├── forgot-password.html
    ├── index.html
    ├── login.html
    ├── register.html
    └── reset-password.html
```

---

## Setup & Installation

### Prerequisites
- [Node.js](https://nodejs.org/)
- [MongoDB](https://www.mongodb.com/) running locally or a MongoDB connection URI

### 1. Install dependencies
```bash
cd backend
npm install
```

### 2. Configure environment variables
Create or update `backend/.env` with the required keys:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
SESSION_SECRET=your_session_secret
EMAIL_USER=your_gmail_address
EMAIL_PASS=your_gmail_app_password
GOOGLE_CLIENT_ID=your_google_oauth_client_id
GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback
```

### 3. Run the application
From the `backend` folder:

```bash
# Production
npm start

# Development (with nodemon)
npm run dev
```

Then open `http://localhost:5000` in your browser.

---

## API Overview

### Auth (`/api/auth`)
- `POST /register` — Register a new user
- `POST /login` — Log in with email and password
- `GET /check` — Verify current session
- `POST /logout` — Destroy session
- `POST /forgot-password` / `POST /reset-password` — Password reset flow
- `GET /google` & `GET /google/callback` — Google OAuth login

### Notes (`/api/notes`, authenticated)
- `GET /` & `GET /:id` — List accessible notes / get a single note
- `POST /` — Create a note
- `PUT /:id` — Update a note (auto-save and manual updates)
- `DELETE /:id` — Delete a note and its attachment files (owner only)
- `PATCH /:id/pin`, `PATCH /:id/favorite`, `PATCH /:id/archive` — Toggle note flags
- `POST /:id/checklist`, `PATCH /:id/checklist/:taskId`, `DELETE /:id/checklist/:taskId` — Manage checklist tasks
- `POST /:id/attachments`, `GET /:id/attachments/:attachmentId`, `DELETE /:id/attachments/:attachmentId` — Upload, view/download (`?download=1`), and delete attachments
- `POST /:id/share/email`, `PATCH /:id/share/user/:userId`, `DELETE /:id/share/user/:userId` — Share via email and manage/revoke user permissions (owner only)
- `POST /:id/share/link`, `DELETE /:id/share/link` — Create/update or revoke secure share links (owner only)
- `POST /share/accept` — Redeem a share link token

### Categories & Folders (`/api/categories`, `/api/folders`, authenticated)
- `GET /`, `POST /`, `DELETE /:id` — List, create, and delete categories or folders
