# Hostinger Deployment - Quick Reference Card

## 🎯 RECOMMENDED SETUP (Option 1 - Integrated)

```
┌─────────────────────────────────────────┐
│     Your Domain                         │
│   yoursite.com / yourdomain.com         │
└─────────┬───────────────────────────────┘
          │
          │ SINGLE HOSTINGER NODE.JS APP
          │ (Hostinger takes care of hosting)
          │
    ┌─────┴──────┐
    │             │
    ▼             ▼
┌─────────┐  ┌──────────┐
│ Frontend│  │  Backend │
│(React)  │  │ (Express)│
│ /dist   │  │ /api     │
└─────────┘  └──────────┘
    │             │
    └─────┬───────┘
          │
   Same Port 3001
   Same Domain
```

---

## 📋 QUICK STEPS

### Step 1: Build Frontend (Your Mac)
```bash
cd client
npm run build
# Creates /dist folder ✅
```

### Step 2: Create Hostinger App
- Login to hostinger.com
- Go to Applications → Create Node.js App
- Get SSH credentials and app path
- Save them!

### Step 3: Upload Files
```bash
scp -r /Users/amareshangadi/Desktop/propz-platform/* \
  username@hostname:/home/username/applications/your_app/
```

### Step 4: Install & Configure
```bash
# SSH into Hostinger
ssh username@hostname
cd /home/username/applications/your_app

# Install
npm install

# Create .env
echo "NODE_ENV=production" > .env
echo "PORT=3001" >> .env
echo "CORS_ORIGIN=https://yourdomain.com" >> .env
```

### Step 5: Start Server
- Go to Hostinger Control Panel
- Click Start on your app
- Or: `node server.js`

### Step 6: Add Domain
- Hostinger Control Panel → Domains
- Add your domain
- Point to Node.js app
- Auto SSL ✅

### Step 7: Test
```bash
curl https://yourdomain.com/api/projects
curl https://yourdomain.com/
```

---

## 🔗 WHAT YOU GET

| URL | Serves | Type |
|-----|--------|------|
| `https://yourdomain.com/` | React frontend | Page |
| `https://yourdomain.com/projects` | React (SPA) | Page |
| `https://yourdomain.com/admin/login` | React (SPA) | Page |
| `https://yourdomain.com/api/projects` | Backend API | JSON |

---

## 📁 FILE STRUCTURE ON HOSTINGER

```
/home/username/applications/your_app/
├── server.js                    ← Main file
├── package.json                 ← Dependencies
├── .env                         ← Config (YOU CREATE)
├── client/
│   └── dist/                    ← Production build (from npm run build)
│       ├── index.html
│       ├── assets/
│       └── ...
├── db/
│   └── inMemoryStore.js         ← 28 projects data
├── controllers/
│   └── projectController.js
├── routes/
│   └── projectRoutes.js
├── config/
│   └── db.js
└── node_modules/                ← Auto created by npm install
```

---

## 🔐 ADMIN CREDENTIALS

```
Login Page: https://yourdomain.com/admin/login
Email:     <set-via-ADMIN_EMAIL>
Password:  <set-via-ADMIN_PASSWORD>
```

---

## ⚙️ ENVIRONMENT VARIABLES (.env)

```
NODE_ENV=production
PORT=3001
CORS_ORIGIN=https://yourdomain.com
# MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/propz (optional)
```

---

## 🐛 TROUBLESHOOTING

### Server won't start?
```bash
npm install
node server.js
# Check errors in console
```

### CORS errors?
- Update `.env` CORS_ORIGIN
- Restart server

### Blank frontend page?
```bash
ls -la client/dist/
# If empty, run: npm run build
```

### API not working?
```bash
curl https://yourdomain.com/api/projects
# Should return JSON with 28 projects
```

---

## 💾 DATABASE

**Current:** In-memory (28 projects in inMemoryStore.js)
- ✅ Works immediately
- ❌ Lost on restart

**Better:** MongoDB Atlas (free)
- ✅ Permanent storage
- ✅ Works with existing code
- Just update `.env` MONGODB_URI

---

## 📊 HOSTINGER PLANS

| Plan | Price | Specs |
|------|-------|-------|
| Node.js Starter | ~$5-7/mo | Good for this project |
| Node.js Pro | ~$10-15/mo | More resources |
| VPS | ~$3+/mo | Full control |

---

## ✅ DEPLOYMENT CHECKLIST

**Before Upload:**
- [ ] Frontend built: `npm run build`
- [ ] server.js ready
- [ ] package.json correct

**On Hostinger:**
- [ ] SSH connected
- [ ] Files uploaded
- [ ] `npm install` done
- [ ] `.env` created
- [ ] Server started
- [ ] Domain added
- [ ] SSL enabled

**Testing:**
- [ ] API responds
- [ ] Frontend loads
- [ ] Admin login works
- [ ] All routes function

---

## 🚀 YOU'RE DONE WHEN

```bash
# This works
curl https://yourdomain.com/api/projects

# And this loads
curl https://yourdomain.com/

# And admin works
https://yourdomain.com/admin/login
```

---

## 📚 REFERENCE FILES

- Full details: `HOSTINGER_SETUP.md` (this file)
- Complete guide: `DEPLOYMENT_GUIDE.md`
- Status check: `DEPLOYMENT_CHECKLIST.md`

---

**Total Setup Time: ~30 minutes** ⏱️
