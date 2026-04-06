# Hostinger Hosting - Visual Guide

## YOUR SETUP (All 3 Options)

---

## OPTION 1: INTEGRATED (RECOMMENDED) ⭐

```
┌──────────────────────────────────────┐
│       YOUR DOMAIN                    │
│    yourdomain.com              │
└────────────────┬─────────────────────┘
                 │
         ┌───────┴──────────┐
         │                  │
         ▼                  ▼
     ┌────────┐         ┌────────┐
     │Frontend│         │Backend │
     │ React  │────────▶│Express │
     │ /dist  │         │ /api   │
     └────────┘         └────────┘
         │                  │
         └────────┬─────────┘
                  │
        ┌─────────▼──────────┐
        │ Single Node.js App │
        │ Port 3001          │
        │ Hostinger          │
        └────────────────────┘

✅ Same URL for everything
✅ Easiest setup
✅ Cheapest ($5-7/month)
✅ All features work
```

---

## OPTION 2: SEPARATE - NETLIFY + HOSTINGER

```
┌──────────────────┐              ┌──────────────────┐
│   YOUR DOMAIN    │              │  YOUR DOMAIN     │
│ yourdomain.com   │              │  (API)           │
│                  │              │ api.yourdomain   │
│  Frontend         │              │                  │
│ React SPA        │              │  Backend         │
│                  │              │ Express API      │
│  www            │              │                  │
│  /projects      │              │  /api/projects   │
│  /admin         │              │  /api/leads      │
└──────────────────┘              └──────────────────┘
        │                                │
        ▼                                ▼
  ┌────────────┐                  ┌────────────┐
  │  Netlify   │                  │ Hostinger  │
  │  (Free)    │                  │Node.js App │
  │  CDN       │                  │            │
  └────────────┘                  └────────────┘

✅ Frontend uses Netlify CDN (fast)
✅ Backend on Hostinger
✅ Separate scaling
⚠️ Need 2 services
⚠️ Domain setup more complex
```

---

## OPTION 3: TWO HOSTINGER SERVERS

```
┌─────────────────────┐      ┌─────────────────────┐
│  yourdomain.com     │      │ api.yourdomain.com  │
│                     │      │                     │
│ Frontend Server     │      │ Backend Server      │
│ Hostinger #1        │      │ Hostinger #2        │
│                     │      │                     │
│ React App           │      │ Express API         │
│ Port 80/443         │      │ Port 3001           │
└─────────────────────┘      └─────────────────────┘

⚠️ Most expensive
⚠️ Most complex
✅ Full isolation
✅ Best for enterprise
```

---

## STEP-BY-STEP (OPTION 1)

### LOCAL MAC (That's you now)
```
Step 1: Build Frontend
cd client && npm run build
        │
        └─► Creates /dist folder ✅

Step 2: Prepare files
        (Already done! server.js configured)
        │
        └─► Ready to upload ✅
```

### HOSTINGER CLOUD

```
Step 3: Create Node.js App
hostinger.com ─► Applications ─► New App
        │
        └─► Get SSH credentials ✅

Step 4: Upload via SSH
scp -r . username@hostname:/app/path/
        │
        └─► All files on Hostinger ✅

Step 5: Install Dependencies
npm install
        │
        └─► Dependencies ready ✅

Step 6: Create Configuration
echo "NODE_ENV=production" > .env
        │
        └─► App configured ✅

Step 7: Start Server
Click "Start" in control panel
        │
        └─► Server running ✅

Step 8: Add Your Domain
hostinger.com ─► Domains ─► Add Domain
        │
        └─► Domain pointing ✅

Step 9: Enable SSL
(Auto-enabled by Hostinger)
        │
        └─► HTTPS working ✅
```

---

## WHAT EACH PART DOES

### FRONTEND (React)
```
┌─────────────────────────────┐
│  /client/dist/              │
│                             │
│  ├─ index.html        ◄──── Loaded first
│  ├─ assets/           ◄──── CSS, JS, images
│  └─ ...               ◄──── Everything else
│                             │
│  React handles ALL routes:  │
│  • /                        │
│  • /projects                │
│  • /admin/login             │
│  • /admin/dashboard         │
│  (React Router)             │
└─────────────────────────────┘
```

### BACKEND (Express)
```
┌──────────────────────────┐
│  server.js               │
│                          │
│  Serves:                 │
│  • /             ◄─ Frontend (index.html)
│  • /api/projects ◄─ API (JSON)
│  • /api/leads    ◄─ API (JSON)
│  • /*            ◄─ SPA fallback
│                          │
│  On Port 3001            │
│  (Hostinger handles)     │
└──────────────────────────┘
```

---

## YOUR URLS AFTER DEPLOYMENT

```
HOME PAGE
https://yourdomain.com/
        │
        └─► Loads React frontend ✅

PROJECTS
https://yourdomain.com/projects
        │
        └─► React Router handles ✅

PROJECT DETAIL
https://yourdomain.com/projects/dsr-evoq
        │
        └─► Fetches from /api/projects/dsr-evoq ✅

ADMIN LOGIN
https://yourdomain.com/admin/login
        │
        └─► React renders login form ✅

ADMIN DASHBOARD
https://yourdomain.com/admin/dashboard
        │
        └─► Shows 28 projects ✅

API (Raw Data)
https://yourdomain.com/api/projects
        │
        └─► Returns JSON with 28 projects ✅

API (Single Project)
https://yourdomain.com/api/projects/dsr-evoq
        │
        └─► Returns single project JSON ✅
```

---

## TIME ESTIMATE

```
Build Frontend (Mac)      ⏱️  2 min
Create Hostinger App      ⏱️  2 min
Upload Files               ⏱️  3 min
Install Dependencies       ⏱️  3 min
Configure .env             ⏱️  1 min
Start Server               ⏱️  1 min
Add Domain                 ⏱️  2 min
Wait for DNS               ⏱️  5 min (or 24 hours)
─────────────────────────────────
TOTAL                      ⏱️  19 min (+ DNS)
─────────────────────────────────

🚀 LIVE! 🚀
```

---

## DECISION TREE

```
                    Choose Your Setup
                           │
                ┌──────────┬──┴───────────┐
                │          │              │
                ▼          ▼              ▼
            OPTION 1   OPTION 2        OPTION 3
         INTEGRATED   SEPARATE        TWO SERVERS
         (Easiest)    (Better CDN)    (Enterprise)
                │          │              │
            ✅ Use        ⚠️ More        ❌ Avoid
            THIS          complex       (unless large)
                │
                ▼
         1. Build frontend
         2. Create Hostinger app
         3. Upload files
         4. Install deps
         5. Create .env
         6. Start server
         7. Add domain
         8. Done! 🎉
```

---

## REAL EXAMPLE

**Your Scenario:**
```
Domain: propz-realtors.com
Server Region: India (Bangalore)
Plan: Hostinger Starter ($5/month)
```

**What You Get:**
```
Website:        https://propz-realtors.com/
Admin:          https://propz-realtors.com/admin/login
API:            https://propz-realtors.com/api/projects
Projects List:  https://propz-realtors.com/projects
Storage:        In-memory (28 projects)
```

**Files on Hostinger:**
```
/home/youruser/applications/propz-app/
├── client/dist/        ◄─ Frontend
├── server.js           ◄─ Backend
├── db/                 ◄─ Data
├── .env                ◄─ Config
└── node_modules/       ◄─ Dependencies
```

---

## KEY POINTS

✅ **Both frontend & backend on ONE Hostinger server**
✅ **Same port (handled by Hostinger)**
✅ **Same domain (no CORS complexity)**
✅ **Single .env file with one domain**
✅ **server.js already configured for this**
✅ **Cheapest option ($5-7/month)**
✅ **Easiest setup** (~20 minutes)

---

## START HERE 👇

Look at these files in this order:

1. **HOSTINGER_QUICK_REFERENCE.md** ← Start here (2 min)
2. **HOSTINGER_COMMANDS.md** ← Exact commands (execute)
3. **HOSTINGER_SETUP.md** ← Detailed explanation
4. **DEPLOYMENT_GUIDE.md** ← Full reference

All in `/Users/amareshangadi/Desktop/propz-platform/`

---

## YOU'RE READY! 🚀

Everything is built and configured.
Start with Step 1 of HOSTINGER_COMMANDS.md and run the commands.
You'll have a live website in 20 minutes.

Good luck!
