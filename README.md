# TripGenie Pakistan

A Next.js, TypeScript, Tailwind CSS & Supabase travel-planning and 10-category online reservation platform for Pakistan.

## Setup & Deployment

1. **Supabase Database**:
   - Create a Supabase project and run `supabase/schema.sql` in the SQL Editor.
2. **Environment Variables**:
   - Copy `.env.example` to `.env.local` (and add the same variables in Vercel Project Settings).
3. **Push to GitHub & Deploy on Vercel**:
   ```bash
   git add .
   git commit -m "Build TripGenie Pakistan platform"
   git remote add origin https://github.com/<YOUR_USERNAME>/tripgenie-pakistan.git
   git branch -M main
   git push -u origin main
   ```
   Then import the repository on [vercel.com/new](https://vercel.com/new) and deploy.

## Author

- **Malaika Nawab**
