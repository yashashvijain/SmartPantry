# 🧚 Cottage Kitchen (Smart Pantry)

Keep track of the food in your kitchen, use it before it goes bad, and find something to cook with it.

**Live site:** https://smart-pantry-sand-pi.vercel.app

Built with React and Express. It works on phones, tablets and computers, and runs on your own computer without a database or any API keys.

## Features

- **Pantry shelves:** your food is shown as glass jars that tilt with the mouse and empty as shelf life runs out.
- **Fruits, vegetables and liquids:** set how many days they stay good instead of an expiry date. The app suggests a number from the name.
- **Reminders:** items with two days or less left hang as tags above the shelves.
- **Easy amounts:** use + and −, or click the amount and type it. Units include pieces, grams, kilograms, milliliters and liters.
- **Recipes:** browse, search, save favorites, write reviews, and add your own recipes.
- **AI Fusion Chef:** ask cooking questions in English, Hindi or Hinglish. Needs a free Gemini API key.
- **Accounts:** each person has their own pantry. Forgotten passwords are reset with a one-time code sent by email.

## Getting started

You need [Node.js](https://nodejs.org) 22.12 or newer.

1. Download the code:

   ```bash
   git clone https://github.com/yashashvijain/SmartPantry.git
   cd SmartPantry
   ```

2. Install the packages:

   ```bash
   npm install --prefix backend
   npm install --prefix frontend
   ```

3. Create your settings file by copying `backend/.env.example` to `backend/.env`. On Windows PowerShell:

   ```powershell
   Copy-Item backend/.env.example backend/.env
   ```

   On macOS or Linux:

   ```bash
   cp backend/.env.example backend/.env
   ```

4. Start the app:

   ```bash
   npm run dev
   ```

5. Open http://localhost:3000 and click **Create kitchen key** to sign up. If port 3000 is busy, use the address shown in the terminal.

## Settings

All settings go in `backend/.env`. Everything here is optional.

| Setting | What it does | Without it |
| --- | --- | --- |
| `PORT` | Port for the backend. If you change it, also change the proxy in `frontend/vite.config.js`. | Uses 5000 |
| `MONGODB_URI` | Address of a MongoDB database | Data is saved in JSON files in `backend/data` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Email account that sends password reset codes. Gmail needs an [app password](https://myaccount.google.com/apppasswords), not your normal one. | The code is printed in the backend terminal |
| `GEMINI_API_KEY` | Connects the AI Fusion Chef. [Create a key](https://aistudio.google.com/apikey). | The chef only knows a few built-in recipes |
| `GEMINI_MODEL` | Gemini model to use | Uses `gemini-3.5-flash-lite` |

**Never commit `backend/.env`.** It holds your passwords and keys, and Git already ignores it.

## Project structure

```
api/             Runs the backend on Vercel
backend/
  controllers/   Handles requests for pantry, recipes, users and the AI chef
  models/        MongoDB models
  routes/        API routes
  utils/         JSON storage, sessions, passwords and email
  cron/          Checks for food that is about to expire
  scripts/       Sample data and database clearing
frontend/
  src/components/  Screens and interface parts
  src/lib/         Shelf life, expiry and password rules
dev.js           Starts the backend and frontend together
```

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the backend and frontend |
| `npm run build --prefix frontend` | Builds the frontend into `frontend/dist` |
| `npm run seed -- you@example.com` | Replaces that account's pantry with sample items (MongoDB only) |

`node backend/scripts/clearDb.js` deletes **all** accounts, pantry items and saved recipes. This can't be undone.

## Putting it online with Vercel

The included `vercel.json` sets up the website and the backend together.

1. Import this repository in [Vercel](https://vercel.com/new). Leave the build settings as they are.
2. Create a free [MongoDB Atlas](https://www.mongodb.com/products/platform/atlas-database) database. Vercel can't save data in files, so sign-up and login need it.
3. In the Vercel project, open **Settings > Environment Variables** and add `MONGODB_URI`. Add the `SMTP_*` and `GEMINI_API_KEY` settings too if you want reset emails and the AI chef.
4. Redeploy. After that, every push to `main` updates the site.

## Security

- Passwords are hashed with scrypt and need at least 8 characters, with a capital letter, a small letter, a number and a symbol.
- Sessions use a cookie that page scripts can't read, and end on the server when you log out.
- Reset codes work once, expire after 10 minutes and are cancelled after five wrong tries.
- Login, sign-up, reset codes and AI chef questions are limited to slow down guessing and abuse.
