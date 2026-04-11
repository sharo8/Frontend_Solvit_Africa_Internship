# SOLVIT Africa - Internship Monitoring System (Frontend)

Frontend for [SOLVIT Africa](https://solvit.africa/) AI-Enhanced Student Internship Monitoring and Performance Tracking System.

## Stack

- **React 18** + **TypeScript**
- **Vite**
- **Tailwind CSS**
- **React Router v6**
- **Axios** (API client with JWT refresh)
- **jspdf** (PDF export), **xlsx** (Excel export)
- **date-fns**, **lucide-react**

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Logo**  
   Copy the SOLVIT Africa logo to `public/logo.png` (e.g. from `assets/` in this project). The app uses `/logo.png` in the sidebar and auth layout.

3. **Backend**  
   Ensure the backend runs on `http://localhost:8080`. The Vite dev server proxies `/api` to `http://localhost:8080`.

## Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Build

```bash
npm run build
npm run preview   # preview production build
```

## Features

- **Auth:** Login (email + password → OTP), Verify OTP, Register, Forgot password, Reset password
- **3 roles:** Intern, Supervisor, Admin — each with a dedicated dashboard and sidebar
- **Sidebar:** Toggle, logo, nav links by role, logged-in user bar at bottom
- **Notifications:** Bell icon with dropdown; mark as read
- **Intern:** Profile (with photo upload), Attendance (check-in/out), My Tasks, Leave requests, Feedback
- **Supervisor:** My Interns, Validate attendance, Assign tasks, Leave approvals, Reports
- **Admin:** Users, Reports (PDF/Excel), Audit log, Announcements
- **Reports:** Export KPIs and at-risk data as PDF or Excel
- **Validations:** Form validation on login, register, reset password, leave, tasks
- **Security:** JWT in localStorage, refresh token, protected routes by role

## Environment

Optional: create `.env` with `VITE_API_URL=http://localhost:8080` if the frontend is served from a different origin (e.g. production). For dev, the Vite proxy uses the same origin.
