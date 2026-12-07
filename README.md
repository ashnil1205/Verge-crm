
# VERGE CRM

An internal business management and operations platform built for Verge.

Verge CRM brings client management, project tracking, financial records, content planning and daily operations into one central workspace.

## Features

- **Dashboard** – Overview of agency activities and performance.
- **Client Management** – Manage client details and relationships.
- **Project Management** – Track projects, deadlines and progress.
- **Calendar & Tasks** – Organise schedules, tasks and deliverables.
- **Finances** – Track income, expenses, payments and monthly summaries.
- **Follow-ups** – Manage client follow-ups and reminders.
- **Content Posts** – Plan and manage social media content.
- **Reports** – View consolidated business and operational analytics.

## Tech Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- Supabase
- Vercel
- GitHub

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/ashnil1205/Verge-crm.git
```

### 2. Navigate into the project

```bash
cd Verge-crm
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env.local` file in the project root.

Add:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_publishable_key
```

Replace the placeholder values with your actual Supabase credentials.

### 5. Start the development server

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## Deployment

The application is configured for deployment through Vercel.

Add the required Supabase environment variables to your Vercel project settings before deploying.

## Access

Verge CRM is an internal workspace intended for authorised Verge administrators.

---

Built for Verge.
