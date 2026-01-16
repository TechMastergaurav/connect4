# Deployment Guide for Connect 4 Game

## ⚠️ Important Note

**Vercel serverless functions do NOT support persistent WebSocket connections** required by Socket.io. You have two options:

### Option 1: Deploy Frontend to Vercel + Backend Separately (Recommended)

### Option 2: Use Alternative Real-time Services

---

## Option 1: Vercel (Frontend) + Separate Backend Hosting

### Step 1: Deploy Backend to Railway/Render/Fly.io

#### Using Railway (Recommended - Easiest):

1. **Sign up at [railway.app](https://railway.app)**
2. **Create New Project** → "Deploy from GitHub repo"
3. **Select your repository**
4. **Configure:**
   - Root Directory: `server`
   - Build Command: `npm install`
   - Start Command: `node index.js`
5. **Add Environment Variables:**
   - `PORT` (Railway will auto-assign, use `process.env.PORT || 5000`)
   - `SUPABASE_URL` (if using Supabase)
   - `SUPABASE_ANON_KEY` (if using Supabase)
6. **Get your backend URL** (e.g., `https://your-app.railway.app`)

#### Using Render:

1. **Sign up at [render.com](https://render.com)**
2. **New → Web Service**
3. **Connect your GitHub repo**
4. **Settings:**
   - Root Directory: `server`
   - Build Command: `npm install`
   - Start Command: `node index.js`
   - Environment: Node
5. **Add Environment Variables** (same as Railway)
6. **Get your backend URL**

### Step 2: Update Backend for Production

Update `server/index.js`:

```javascript
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

### Step 3: Deploy Frontend to Vercel

1. **Install Vercel CLI:**
   ```bash
   npm i -g vercel
   ```

2. **Login to Vercel:**
   ```bash
   vercel login
   ```

3. **In your project root, deploy:**
   ```bash
   vercel
   ```

4. **Set Environment Variable:**
   - Go to Vercel Dashboard → Your Project → Settings → Environment Variables
   - Add: `VITE_SOCKET_URL` = `https://your-backend-url.railway.app` (or Render URL)

5. **Redeploy** after adding environment variable

### Step 4: Update CORS in Backend

Update `server/socket.js`:

```javascript
const io = new Server(server, {
  cors: {
    origin: [
      "http://localhost:3000",
      "https://your-vercel-app.vercel.app"
    ],
    methods: ["GET", "POST"],
  },
});
```

---

## Option 2: Full Vercel Deployment (Limited Functionality)

If you want to try Vercel for everything (Socket.io will have issues):

1. **Create `api/index.js`** (already created)
2. **Update `vercel.json`** to include API routes
3. **Deploy to Vercel**

**Note:** This won't work well because Vercel serverless functions timeout and don't maintain WebSocket connections.

---

## Quick Deploy Commands

### Deploy to Vercel:
```bash
# From project root
vercel
```

### Deploy to Railway:
```bash
# Install Railway CLI
npm i -g @railway/cli

# Login
railway login

# Initialize
railway init

# Deploy
railway up
```

---

## Environment Variables Needed

### Frontend (Vercel):
- `VITE_SOCKET_URL` - Your backend URL

### Backend (Railway/Render):
- `PORT` - Server port (auto-assigned on Railway)
- `SUPABASE_URL` - If using Supabase
- `SUPABASE_ANON_KEY` - If using Supabase

---

## Testing After Deployment

1. **Frontend:** Visit your Vercel URL
2. **Backend:** Test Socket.io connection
3. **Check browser console** for connection errors
4. **Test game functionality**

---

## Troubleshooting

### Socket.io Connection Issues:
- Check CORS settings in backend
- Verify `VITE_SOCKET_URL` is set correctly
- Check backend logs for errors
- Ensure backend is running and accessible

### Build Errors:
- Make sure all dependencies are in `package.json`
- Check Node version compatibility
- Review build logs in Vercel dashboard

---

## Alternative: Use Pusher or Ably

If you want to use Vercel for everything, consider replacing Socket.io with:
- **Pusher** - Real-time messaging service
- **Ably** - Real-time infrastructure
- **Supabase Realtime** - If using Supabase

These work better with serverless architectures.
