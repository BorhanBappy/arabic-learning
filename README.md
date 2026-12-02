# আরবি শিক্ষা (Arabic Learning)

Mobile-friendly Next.js site for learning Arabic letters, makhraj, dua and surahs. Drop any `.md` file under `docs/` and it shows up automatically &mdash; delete it and it disappears.

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Add / remove docs

Anything you put under the `docs/` folder is indexed at build time:

```
docs/
  dua/
    namaz-1-sana.md
  quran/
    00-fatiha.md
  README.md
```

- Restart `npm run dev` (or run `node scripts/copy-docs.mjs`) after adding files.
- The first-level folder name becomes the module/section heading on the home page.

## Deploy (Vercel)

Import the repo in Vercel. Environment variables:

- `VOICE_ADMIN_PASSWORD`: password to upload/delete shared letter voices
- `BLOB_READ_WRITE_TOKEN`: added automatically when a Vercel Blob store is created

The site needs a server (API route), so GitHub Pages static export is not supported.
