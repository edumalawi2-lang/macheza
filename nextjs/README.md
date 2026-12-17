# MUDZI Next.js + Supabase

This folder contains the deployable Next.js migration of the PHP/Mysql MUDZI application.

## Setup

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in Supabase values.
3. Run `supabase/migrations/001_initial_schema.sql`, `002_rls.sql`, and `003_storage.sql` in the Supabase SQL Editor.
4. Enable Email auth and configure `http://localhost:3000/auth/callback` as a redirect URL.
5. `npm run dev`

## Deployment

Import this folder as the Vercel project root. Add the `.env.example` variables in Vercel. Set `NEXT_PUBLIC_APP_URL` to the production URL. Never expose `SUPABASE_SERVICE_ROLE_KEY` to browser code.

## Migration notes

Existing MySQL password hashes cannot be reused by Supabase Auth. Migrate users through Supabase Auth or send password-reset emails. The schema preserves profiles, friendships, conversations, messages, stories, posts, marketplace, support, notifications and media relationships. RLS protects private tables and storage.
