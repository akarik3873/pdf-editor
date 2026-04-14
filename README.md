# PDF Editor

React + Express + Supabase PDF editor with a dark mobile-style annotation UI and horizontal page scrolling.

## Quick start

```bash
# 1. Install deps
npm install

# 2. Copy env file and fill in your Supabase keys
cp .env.example .env
cp .env.example client/.env

# 3. Run the Supabase schema
#    Open supabase/schema.sql and run it in the Supabase SQL editor.

# 4. Start dev servers (client on :5173, server on :5000)
npm run dev
```

## Layout

- `client/` — React (Vite, JavaScript)
- `server/` — Express (JavaScript)
- `supabase/schema.sql` — DDL + storage bucket + RLS policies

See `plan.md` for the full design.
