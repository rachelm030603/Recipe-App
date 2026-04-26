# 🌿 Mise en Place — Recipe from Photo

Snap a photo of ingredients → Gemini Vision identifies them → instant recipe delivered to your app.

## Architecture

```
[React Frontend] → POST /analyze (multipart image)
                → [Express Backend] → Gemini Vision API
                ← { ingredients, recipe }
```

---

## Quick Start

### 1. Get a Gemini API Key

1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Click **Create API Key**
3. Copy the key

---

### 2. Start the Backend

```bash
cd backend
npm install

# Create your env file
cp .env.example .env
# → Paste your Gemini key into GEMINI_API_KEY in .env

npm run dev
# Server runs at http://localhost:3001
```

---

### 3. Start the Frontend

```bash
cd frontend
npm install
npm run dev
# App runs at http://localhost:5173
```

Open your browser at **http://localhost:5173** and you're good to go!

---

## How It Works

1. User picks or takes a photo of their ingredients
2. Frontend POSTs the image as `multipart/form-data` to `/analyze`
3. Backend sends the image to **Gemini 1.5 Flash** with a structured prompt
4. Gemini returns a JSON object with:
   - Detected **ingredients** (name, quantity, tips)
   - A full **recipe** (name, description, prep/cook times, servings, difficulty, cuisine, step-by-step method, chef's tips)
5. Frontend renders the result with tabs for Ingredients, Method, and Tips

---

## API Reference

### `POST /analyze`

**Request:** `multipart/form-data`
| Field | Type | Description |
|-------|------|-------------|
| `image` | File | JPEG / PNG / WebP, max 10MB |

**Response:**
```json
{
  "success": true,
  "data": {
    "ingredients": [
      { "name": "tomatoes", "quantity": "4 medium", "notes": "ripe is best" }
    ],
    "recipe": {
      "name": "Classic Tomato Bruschetta",
      "description": "...",
      "prepTime": "10 mins",
      "cookTime": "5 mins",
      "totalTime": "15 mins",
      "servings": 4,
      "difficulty": "Easy",
      "cuisine": "Italian",
      "steps": [
        { "step": 1, "title": "Prep tomatoes", "instruction": "Dice tomatoes finely..." }
      ],
      "tips": ["Use day-old bread for the crunchiest results"]
    }
  }
}
```

### `GET /health`
Returns `{ "status": "ok", "model": "gemini-1.5-flash" }`

---

## Deployment

### Backend → Railway / Render / Fly.io
- Set `GEMINI_API_KEY` as an environment variable on the platform
- Set `FRONTEND_URL` to your deployed frontend URL (for CORS)

### Frontend → Vercel / Netlify
- Set `VITE_API_URL` to your deployed backend URL
- Run `npm run build` and deploy the `dist/` folder

---

## Project Structure

```
recipe-app/
├── backend/
│   ├── server.js          # Express + Gemini Vision API
│   ├── package.json
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── App.jsx        # Main React component
    │   ├── App.css        # Styles
    │   └── main.jsx       # Entry point
    ├── index.html
    ├── vite.config.js
    └── package.json
```
