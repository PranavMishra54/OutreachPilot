# OutreachPilot

OutreachPilot is a full-stack web application that helps job seekers, interns, and builders discover Indian startup founders, understand why each founder is a strong match for their background, send personalized outreach emails directly via Gmail, and track replies and analytics in one place.

---

## How It Works

1. **Google Sign-Up & Consent (`/signup`, `/login`, `/auth`)**
   - Users authenticate with Google via Firebase Authentication (with Gmail `gmail.send` and `gmail.readonly` OAuth scopes).
   - On first-time sign-up, users are asked for explicit consent to send Gmail emails on their behalf and track sent outreach.
2. **Resume Upload & Background Setup (`/resume`, `/start`)**
   - Users can upload a PDF or image resume (up to 5 MB), which is stored in Cloudinary and parsed to auto-fill their profile (`name`, `email`, `education`, `companies`, `skills`, `interests`, `goal`, `background`) in Supabase.
3. **Founder Matching (`/matches`, `/people/:id`)**
   - Loads Indian startup founders from the Supabase `founders` table.
   - Ranks founders by relevance score (`pts`) using shared skills, sector interests, and education, and displays full founder details (role, company, country, sector, domain, experience, education, skills, and verified source).
   - Includes a one-click **Send email** button on match cards and an editable **Send via Gmail** composer on each founder profile page (currently configured in test mode to send to the signed-in user's own email for safe delivery and reply testing).
4. **Outreach & Reply Tracking (`/outreach`, `/dashboard`)**
   - Tracks sent emails in Supabase `outreach_drafts` (`recipient_email`, `gmail_message_id`, `gmail_thread_id`, `status`, `reply_snippet`).
   - **Check Gmail replies** queries the user's tracked Gmail threads via the Gmail REST API and automatically updates replied threads to `Replied`.
   - Logs key events (`page_view`, `outreach_consent_updated`, `email_sent`, `email_send_failed`, `email_reply_received`) to **Google Analytics 4**.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, Firebase Web SDK, Google Analytics 4 (`gtag.js`)
- **Backend:** Node.js, Express 5, Firebase Admin SDK, Supabase JS Client, Cloudinary, Multer, `pdf-parse`
- **Database:** Supabase (PostgreSQL)

---

## Project Structure

```text
OutreachPilot/
├── Backend/
│   ├── config/          # Firebase Admin, Supabase, and Cloudinary clients
│   ├── middleware/      # Firebase ID token verification middleware
│   ├── routes/          # auth, profile, founders, and outreach API routes
│   ├── utils/           # Resume text/field parser
│   ├── schema.sql       # Supabase PostgreSQL schema & seed founders
│   ├── server.js        # Express entry point
│   └── .env.example
└── Frontend/
    ├── public/          # Favicon and static assets
    ├── src/
    │   ├── components/  # Navbar, Hero, Marquee, Stats, Services, ConsentModal, etc.
    │   ├── context/     # AuthContext (Firebase + Gmail OAuth + consent state)
    │   ├── lib/         # API client, Firebase config, GA4 analytics, matching logic
    │   └── pages/       # Dashboard, Matches, Person, Outreach, Start, Resume, Auth
    └── .env.example
```

---

## Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- A **Supabase** project
- A **Firebase** project with **Google Sign-In** enabled (and a Firebase service account key)
- A **Google Cloud** project (same project as Firebase) with the **Gmail API** enabled and OAuth consent screen configured with `https://www.googleapis.com/auth/gmail.send` and `https://www.googleapis.com/auth/gmail.readonly`
- A **Cloudinary** account (for resume uploads)
- A **Google Analytics 4** Measurement ID (`G-XXXXXXXXXX`)

---

## Setup Instructions

### 1. Database Setup (Supabase)
1. Open your Supabase project's **SQL Editor**.
2. Copy and run the contents of [`Backend/schema.sql`](Backend/schema.sql).
   - This creates `users`, `profiles`, `founders`, and `outreach_drafts`, seeds initial Indian startup founders, and grants privileges to `service_role`.

### 2. Backend Setup
1. Navigate to the backend folder and install dependencies:
   ```bash
   cd Backend
   npm install
   ```
2. Create `Backend/.env` from `Backend/.env.example`:
   ```env
   PORT=5000
   FRONTEND_URL=http://localhost:8080,http://localhost:5173

   SUPABASE_URL=your_supabase_project_url
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

   FIREBASE_PROJECT_ID=your_firebase_project_id
   FIREBASE_CLIENT_EMAIL=your_firebase_service_account_email
   FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

   CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
   CLOUDINARY_API_KEY=your_cloudinary_api_key
   CLOUDINARY_API_SECRET=your_cloudinary_api_secret
   ```
3. Start the backend server:
   ```bash
   npm run dev
   ```
   The API will run at `http://localhost:5000` (`GET /api/health` to verify).

### 3. Frontend Setup
1. Navigate to the frontend folder and install dependencies:
   ```bash
   cd Frontend
   npm install
   ```
2. Create `Frontend/.env` from `Frontend/.env.example`:
   ```env
   VITE_API_URL=http://localhost:5000

   VITE_FIREBASE_API_KEY=your_firebase_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
   VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_firebase_storage_bucket
   VITE_FIREBASE_MESSAGING_SENDER_ID=G-XXXXXXXXXX
   VITE_FIREBASE_APP_ID=your_firebase_app_id
   ```
   *(Optional: you can also set `VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX` explicitly for Google Analytics 4.)*
3. Start the frontend development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

---

## Available Scripts

### Backend (`Backend/`)
- `npm start` — Run `node server.js`
- `npm run dev` — Run `node --watch server.js`

### Frontend (`Frontend/`)
- `npm run dev` — Start Vite dev server
- `npm run build` — Build production bundle
- `npm run typecheck` — Run TypeScript type checking
- `npm run lint` — Run ESLint
