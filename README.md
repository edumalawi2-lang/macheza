# MUDZI Next.js + Supabase

This folder is the modern Next.js migration of the existing PHP/Mysql MUDZI application. The PHP source remains at the parent project for reference; this folder contains the deployable application.

## Features

- Supabase Auth with registration, login, password reset and email verification
- Protected App Router pages
- Realtime direct/group chat via Supabase Realtime
- Friends, groups, posts, marketplace, stories, media, support and settings
- Gemini AI proxy
- PostgreSQL schema, indexes and Row Level Security
- Supabase Storage buckets and storage policies
- Responsive MUDZI interface

## Setup

1. Install dependencies:

   ```bash
   cd nextjs
   npm install
   ```

2. Create a Supabase project.
3. Copy `.env.example` to `.env.local` and fill in the project URL, anon key and service-role key.
4. Execute `supabase/all-in-one.sql` in the Supabase SQL Editor. It is safe to run again; existing tables, policies, buckets, and constraints are updated instead of duplicated.
5. Enable Email auth and configure the redirect URL:

   ```text
   http://localhost:3000/auth/callback
   ```

6. Run:

   ```bash
   npm run dev
   ```

## Vercel

Import the `nextjs` folder as the project root and add the variables from `.env.example` in Vercel. Set `NEXT_PUBLIC_APP_URL` to the production URL. Never expose `SUPABASE_SERVICE_ROLE_KEY` to browser code.

## Database migration

The SQL migrations preserve the existing application's entities and relationships in PostgreSQL. Existing MySQL password hashes cannot be reused by Supabase Auth; migrate accounts through Supabase Auth and send password-reset emails, or use the Supabase Admin API to invite users to set passwords.

## Security

Private data is protected by Row Level Security. The service-role key is server-only and is only used by server utilities. Browser code uses the anon key and authenticated Supabase session.
