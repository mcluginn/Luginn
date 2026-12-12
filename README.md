# Mc Luginn · Then to Now

Interactive 3D birthday story experience starring **Mc Luginn** as your 3D storyteller. Built as a static ES-module web app with Three.js, custom Blender room props, and a physical flipbook Memory Scrapbook.

## Run Locally

```powershell
node serve.mjs
```

Then open **http://127.0.0.1:4173** in your browser.

## Deploy on Vercel

Static site deployment with zero build step required (`Framework Preset: Other`). Privacy headers (`X-Robots-Tag: noindex, nofollow, noarchive, noimageindex`) and asset caching are configured in [`vercel.json`](./vercel.json).
