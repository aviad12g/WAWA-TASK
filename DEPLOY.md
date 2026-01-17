# Deployment Guide - WAWA Bio-Climatic Planner

## Option 1: HTML Documents Only (Netlify Drop)

The simplest way to share your product document and architecture diagram:

1. Go to https://app.netlify.com/drop
2. Drag the entire `docs` folder into the browser
3. Done! You get an instant public URL like `https://random-name.netlify.app`

Your files will be at:
- `https://your-site.netlify.app/product_document.html`
- `https://your-site.netlify.app/architecture_diagram.html`

---

## Option 2: Full Application (Vercel + Render)

### Step 1: Deploy Backend to Render (Free)

1. Go to https://render.com and sign up (use GitHub)
2. Click "New" > "Web Service"
3. Connect your GitHub repo or use "Public Git repository"
4. Configure:
   - **Name:** wawa-backend
   - **Root Directory:** backend
   - **Runtime:** Python 3
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Add Environment Variables:
   - `OPENAI_API_KEY` = your OpenAI key
   - `MONDAY_API_KEY` = your Monday.com key (optional)
6. Click "Create Web Service"
7. Wait 2-3 minutes, copy your URL (e.g., `https://wawa-backend.onrender.com`)

### Step 2: Deploy Frontend to Vercel (Free)

1. Go to https://vercel.com and sign up (use GitHub)
2. Click "Add New Project"
3. Import your repository
4. Configure:
   - **Root Directory:** frontend
   - **Framework Preset:** Vite
5. Add Environment Variable:
   - `VITE_API_URL` = your Render backend URL from Step 1
6. Click "Deploy"
7. Done! Your app is live at `https://your-project.vercel.app`

---

## Quick GitHub Setup

If you haven't pushed to GitHub yet:

```bash
cd /Users/mazalcohen/wawa
git init
git add .
git commit -m "Initial commit: WAWA Bio-Climatic Planner"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/wawa.git
git push -u origin main
```

---

## Environment Variables Summary

### Backend (Render)
| Variable | Required | Description |
|----------|----------|-------------|
| OPENAI_API_KEY | Yes | Your OpenAI API key |
| MONDAY_API_KEY | No | Monday.com API key |
| MONDAY_BOARD_ID | No | Monday.com board ID |

### Frontend (Vercel)
| Variable | Required | Description |
|----------|----------|-------------|
| VITE_API_URL | Yes | Your Render backend URL |

---

## Testing Deployment

After deploying, test these:
1. Open your Vercel URL
2. Enter a location (e.g., "Tel Aviv")
3. Run analysis - should work with AI
4. Check PDF export works
5. Check all tabs load correctly

If something doesn't work, check the Render logs for backend errors.
