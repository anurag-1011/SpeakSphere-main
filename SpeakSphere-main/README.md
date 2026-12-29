# SpeakSphere

A language exchange web app. People set the language they speak and the one they are learning, find partners, send friend requests, then chat and make video calls.

![Home page](images/Screenshot_14-7-2025_115358_streamify-ab4y.onrender.com.jpeg)

| Onboarding | Chat | Video call |
|---|---|---|
| ![Onboarding](images/Screenshot_14-7-2025_11569_streamify-ab4y.onrender.com.jpeg) | ![Chat](images/Screenshot_14-7-2025_11537_streamify-ab4y.onrender.com.jpeg) | ![Video call](images/Screenshot_14-7-2025_115051_streamify-ab4y.onrender.com.jpeg) |

## Features

- Sign up and log in, with the session in an HTTP-only cookie
- Profile setup and suggested language partners
- Friend requests, with a notice when one is accepted
- Text chat and video calls through [Stream](https://getstream.io)
- A choice of colour themes, remembered on the device

**Stack:** React 19, Vite, TanStack Query, Zustand, Tailwind CSS and daisyUI. Node.js, Express and MongoDB (Mongoose) on the server.

## Run it locally

You need Node.js 20.19 or later, a MongoDB database, and a free Stream account for the API key and secret.

```bash
git clone https://github.com/anurag-1011/SpeakSphere-main.git
cd SpeakSphere-main/SpeakSphere-main

# 1. API, on http://localhost:5001
cd backend
npm install
cp .env.example .env      # then fill in the values
npm run dev

# 2. Website, on http://localhost:5173 (in a second terminal)
cd frontend
npm install
cp .env.example .env      # then fill in the Stream API key
npm run dev
```

Keep the API on port 5001: in development the website looks for it there.

## Tests

`npm test` in `backend` runs the API tests. They need no database and no Stream account.

## Deploy

With `NODE_ENV=production` the server also serves the built website, so one Node host is enough: run `npm run build`, then `npm start`, from this folder. Set the values from both `.env.example` files on the host; `VITE_STREAM_API_KEY` must be set before the build.

`vercel.json` publishes the website only. Login needs the API, so that setup does not work on its own.

## Credits

Based on [SpeakSphere](https://github.com/Prakhardiwaker/SpeakSphere) by Prakhar Diwaker.
