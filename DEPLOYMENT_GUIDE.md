# Propz Platform - Hostinger Deployment Guide

## Project Overview
- **Frontend**: React.js + TypeScript + Vite (SPA)
- **Backend**: Node.js + Express + in-memory store
- **Admin Dashboard**: Integrated in same React build
- **Ports**: Frontend 8080, Backend 3001

---

## Part 1: Prepare Files for Deployment

### 1.1 Build Frontend for Production
Before deploying, create an optimized production build:

```bash
cd /Users/amareshangadi/Desktop/propz-platform/client
npm run build
# OR if using bun:
bun run build
```

This creates `/client/dist/` folder with optimized React app.

### 1.2 Prepare Backend Files
Ensure backend is ready:

```bash
cd /Users/amareshangadi/Desktop/propz-platform/server
```

Key files to upload:
- `server.js` (main express server)
- `package.json`
- `config/db.js` (optional MongoDB config)
- `controllers/projectController.js`
- `routes/projectRoutes.js`
- `db/inMemoryStore.js` (contains 28 projects)
- `models/Project.js`, `Lead.js`, `Admin.js`
- `uploads/` folder (for file storage if needed)

---

## Part 2: Hostinger Setup

### 2.1 Create Hostinger Account & Node.js App

1. **Login to Hostinger Control Panel**
   - Go to https://www.hostinger.com

2. **Create Node.js Application**
   - Navigate to **Apps** or **Node.js** section
   - Click **Create New Application**
   - Choose:
     - **Node.js Version**: 18 or higher
     - **Environment**: Production
     - **Port**: 3001 (for backend)

3. **Get Application Details**
   - **Hostname**: Will receive subdomain (e.g., `your-app.hostigerapp.com`)
   - **SSH Access**: Get SSH credentials
   - **Application Path**: Usually `/home/your_user/applications/your_app`

### 2.2 Setup Via SSH/Git (Recommended)

Instead of manual FTP upload, use Git for easier updates:

```bash
# 1. SSH into Hostinger
ssh your_user@your_hostname

# 2. Navigate to app directory
cd /home/your_user/applications/your_app

# 3. Clone/Initialize git repo
git init
git remote add origin https://github.com/your_username/your_repo.git
git pull origin main

# 4. Or manually create files via SCP
scp -r /path/to/server/* your_user@your_hostname:/home/your_user/applications/your_app/
scp -r /path/to/client/dist/* your_user@your_hostname:/home/your_user/applications/your_app/public/
```

---

## Part 3: Backend Deployment (Port 3001)

### 3.1 Upload Backend Files

**Structure on Hostinger:**
```
/home/your_user/applications/your_app/
├── server.js
├── package.json
├── db/
│   └── inMemoryStore.js
├── controllers/
│   ├── projectController.js
│   ├── leadController.js
│   └── adminController.js
├── routes/
│   ├── projectRoutes.js
│   ├── leadRoutes.js
│   └── adminRoutes.js
├── models/
│   ├── Project.js
│   ├── Lead.js
│   └── Admin.js
├── config/
│   └── db.js
└── uploads/
```

### 3.2 Install Dependencies

```bash
# SSH into Hostinger
ssh your_user@your_hostname

# Navigate to app
cd /home/your_user/applications/your_app

# Install dependencies
npm install
# OR
yarn install
```

### 3.3 Start Backend Server

**Option A: Using Hostinger's Node.js Manager**
- Go to Hostinger Control Panel → Apps → Your App
- Click **Start** or **Restart**
- Hostinger automatically runs `npm start` or command in package.json

**Option B: Manual Start (if allowed)**
```bash
cd /home/your_user/applications/your_app
node server.js &
```

### 3.4 Verify Backend is Running

```bash
# Test API endpoint
curl https://your-app.hostigerapp.com/api/projects

# Expected response:
# {"success": true, "count": 28, "data": [...]}
```

---

## Part 4: Frontend Deployment (React SPA)

### 4.1 Option A: Host Frontend Separately (Recommended)

**Use Hostinger's Static Website Hosting or Netlify:**

1. **Via Hostinger Static Hosting**
   - Go to **Websites** → **Create New Website**
   - Upload `/client/dist/` folder contents
   - Configure domain/subdomain
   - Set **Index file** to `index.html`
   - Enable **SPA routing** (important for React Router)

2. **Via Netlify (Easiest)**
   - Go to https://netlify.com
   - Connect GitHub repo
   - Build command: `npm run build` (in `/client`)
   - Publish directory: `dist`
   - Deploy

3. **Via Vercel**
   - Go to https://vercel.com
   - Import your project
   - Works out of box with React/TypeScript

### 4.2 Option B: Serve from Same Node.js Server (Integrated)

**In `server.js` (already configured):**

```javascript
// Serves static files from client/dist
app.use(express.static(path.join(__dirname, '../client/dist')));

// SPA fallback routing (already in place)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/dist/index.html'));
});
```

**Steps:**
1. Upload `/client/dist/` folder to server alongside backend
2. Update path in `server.js` if needed
3. Both frontend and backend run on same URL/port 3001
4. Hostinger serves static files + API routes

---

## Part 5: Environment Configuration

### 5.1 Backend Environment Variables

**Create `.env` file in backend directory:**

```env
NODE_ENV=production
PORT=3001
FRONTEND_URL=https://your-domain.com
CORS_ORIGIN=https://your-domain.com
# Optional: MongoDB connection (if using database)
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/propz
```

### 5.2 Frontend Environment Variables

**In `/client/.env.production`:**

```env
VITE_API_URL=https://your-app.hostigerapp.com
VITE_API_BASE=/api
```

### 5.3 Update CORS in Backend

**In `server.js`:**

```javascript
const corsOptions = {
  origin: process.env.CORS_ORIGIN || 'https://your-domain.com',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));
```

---

## Part 6: Admin Dashboard Access

### Admin Credentials
- **Email**: `<set-via-ADMIN_EMAIL>`
- **Password**: `<set-via-ADMIN_PASSWORD>`

### Access Points
1. **Frontend SPA**: `https://your-domain.com/admin/login`
2. **Dashboard**: `https://your-domain.com/admin/dashboard`
3. **Project Management**: `https://your-domain.com/admin/projects`

---

## Part 7: Testing Deployment

### 7.1 Test Backend API

```bash
# Get all projects
curl https://your-app.hostigerapp.com/api/projects

# Get single project
curl https://your-app.hostigerapp.com/api/projects/dsr-evoq

# Create project (admin only)
curl -X POST https://your-app.hostigerapp.com/api/projects \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Project","developer":"Test Dev"}'
```

### 7.2 Test Frontend Routes

- **Main Page**: `https://your-domain.com/`
- **Projects List**: `https://your-domain.com/projects`
- **Project Detail**: `https://your-domain.com/projects/dsr-evoq`
- **Admin Login**: `https://your-domain.com/admin/login`
- **Admin Dashboard**: `https://your-domain.com/admin/dashboard`
- **Shortlist**: `https://your-domain.com/shortlist`

### 7.3 Test Admin Functions

1. Login with credentials above
2. Try creating a new project
3. Try editing a project
4. Try deleting a project
5. Verify changes reflect in frontend

---

## Part 8: Data Persistence (Important)

### Current Setup: In-Memory Store
- ✅ Fast, no database needed
- ✅ Works for up to ~100 projects
- ❌ Data lost on server restart
- ❌ Not suitable for production with persistent data

### For Real Production:

**Switch to MongoDB (Recommended):**

1. **Get MongoDB Atlas Connection String**
   - Go to https://mongodb.com/atlas
   - Create free cluster
   - Get connection string: `mongodb+srv://user:pass@cluster.mongodb.net/propz`

2. **Update Backend `db.js`**
   ```javascript
   const mongoose = require('mongoose');
   
   const connectDB = async () => {
     await mongoose.connect(process.env.MONGODB_URI);
   };
   
   module.exports = connectDB;
   ```

3. **Import in `server.js`**
   ```javascript
   const connectDB = require('./config/db');
   connectDB();
   ```

4. **Add `.env` to Hostinger**
   ```
   MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/propz
   ```

---

## Part 9: Custom Domain Setup

### 9.1 Point Domain to Hostinger

1. **Register Domain** (or transfer existing)
   - GoDaddy, Namecheap, or Hostinger

2. **Update Nameservers**
   - Point domain nameservers to Hostinger's:
     - `ns1.hostinger.com`
     - `ns2.hostinger.com`
     - `ns3.hostinger.com`
     - `ns4.hostinger.com`

3. **Add Domain in Hostinger**
   - Control Panel → Domains
   - Add domain
   - Point to Node.js app

4. **Enable SSL Certificate**
   - Hostinger auto-provides free SSL
   - Configure in control panel
   - Ensure HTTPS is enabled

---

## Part 10: Performance & Monitoring

### 10.1 Monitor Application

**Check logs (via Hostinger SSH):**
```bash
# Backend logs
tail -f /home/your_user/applications/your_app/logs/server.log

# System resources
htop  # Shows CPU, Memory usage
```

### 10.2 Optimize Performance

1. **Enable Gzip Compression**
   ```javascript
   const compression = require('compression');
   app.use(compression());
   ```

2. **Cache API Responses**
   ```javascript
   app.use((req, res, next) => {
     res.set('Cache-Control', 'public, max-age=300');
     next();
   });
   ```

3. **Use CDN for Static Files**
   - Cloudflare (free): https://cloudflare.com
   - Configure in Hostinger → Domains

---

## Part 11: Deployment Checklist

- [ ] Frontend built (`npm run build`)
- [ ] Backend files uploaded to Hostinger
- [ ] `package.json` installed (`npm install`)
- [ ] Environment variables configured (`.env`)
- [ ] Backend running on port 3001
- [ ] Frontend served/uploaded
- [ ] CORS configured correctly
- [ ] Domain/SSL configured
- [ ] API endpoints tested
- [ ] Admin login working
- [ ] Projects visible in frontend
- [ ] Admin panel accessible
- [ ] Database ready (if using MongoDB)
- [ ] Logs monitored

---

## Part 12: Troubleshooting

### Port Already in Use
```bash
# Find process on port 3001
lsof -i :3001
# Kill it
kill -9 PID
```

### CORS Errors
- Check `CORS_ORIGIN` in `.env`
- Ensure frontend URL matches
- Restart backend after changes

### Projects Not Loading
- Check `/api/projects` endpoint directly
- Verify `inMemoryStore.js` has data
- Check browser console for errors
- Verify backend is running

### Admin Login Failing
- Check credentials: `<set-via-ADMIN_EMAIL>` / `<set-via-ADMIN_PASSWORD>`
- Clear browser cache/cookies
- Check backend logs

### Static Files Not Serving
- Verify `/client/dist/` exists
- Check path in `server.js`
- Clear browser cache
- Restart server

---

## Part 13: Local Development vs Production

### Local Setup (What You Have Now)
```bash
# Terminal 1: Backend
cd server
node server.js  # Runs on http://localhost:3001

# Terminal 2: Frontend
cd client
npx serve -s dist -l 8080  # Runs on http://localhost:8080
```

### Production Setup (Hostinger)
```
Single URL: https://your-domain.com
- Frontend: /
- Admin: /admin/login
- API: /api/*
- All served from same origin
```

---

## Summary of Files to Deploy

### Backend Files (to `/server` on Hostinger)
```
server.js
package.json
package-lock.json / bun.lockb
db/inMemoryStore.js
controllers/*.js
routes/*.js
models/*.js
config/db.js
uploads/ (if needed)
```

### Frontend Files (to `/client/dist` on Hostinger or separate host)
```
All files in /client/dist/
(generated by 'npm run build')
```

---

## Next Steps

1. **Hostinger Account Setup** (if not done)
2. **Build frontend** (`npm run build` in `/client`)
3. **Upload/Push files** to Hostinger
4. **Install dependencies** (`npm install`)
5. **Configure environment** (`.env` file)
6. **Start application** (via Hostinger control panel)
7. **Configure domain** (point to Hostinger)
8. **Enable SSL** (auto-provided by Hostinger)
9. **Test all routes** and functionality
10. **Monitor logs** for any issues

---

## Support Resources

- **Hostinger Help**: https://hostinger.com/help
- **Node.js Docs**: https://nodejs.org/docs
- **Express Docs**: https://expressjs.com
- **React Docs**: https://react.dev
- **MongoDB Docs**: https://docs.mongodb.com

---

**Last Updated**: January 2025  
**Status**: Deployment Ready ✅
