This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## No-code reference editor

The public library includes the cleaned workbook records. New references can be added from the private `/admin` page after the CMS is configured; published entries are stored in Supabase and do not require a Git commit or Vercel redeployment.

### One-time setup

1. Create a Supabase project and open its SQL Editor.
2. Run the SQL in [`supabase/schema.sql`](./supabase/schema.sql). Row-level security is enabled; the website accesses this table only through its server-side service key.
3. Add these environment variables to Vercel Project Settings. Add them to `.env.local` for local development (use `.env.example` as a name-only template):
   - `SUPABASE_URL`: the project URL from Supabase API settings.
   - `SUPABASE_SERVICE_ROLE_KEY`: the secret service-role key. Never expose it with a `NEXT_PUBLIC_` prefix or commit its value.
   - `ADMIN_PASSWORD`: a strong, unique password for `/admin`.
   - `ADMIN_SESSION_SECRET`: a random secret of at least 32 characters. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
4. Redeploy after setting the production environment variables, then visit `/admin`.

### Adding a reference

Sign in at `/admin`, fill in the topic and any source details you have, and save it as a draft. Edit or delete drafts before publishing. Publishing requires a source URL or PDF URL; the website labels new links and content as not independently verified. Blank facts stay blank. PDF files themselves should remain in external storage; enter their URL in the form.

The editor can add, edit, publish, and delete draft entries. It does not modify or overwrite the original workbook records. Published references are loaded by the public library from the database.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
