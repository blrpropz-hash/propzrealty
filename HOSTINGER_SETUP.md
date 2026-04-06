# Propz Platform - Hostinger Hosting Guide

---

## OPTION 1: INTEGRATED HOSTING (RECOMMENDED - Simplest)
Both frontend and backend on **ONE Hostinger Node.js server**

### ✅ Benefits
- Single URL for everything
- Easier CORS setup
- Single deployment process
- Cheaper (1 server instead of 2)

### Step 1: Prepare Files

**1.1 Build your frontend:**
```bash
cd /Users/amareshangadi/Desktop/propz-platform/client
npm run build
```
This creates `/client/dist/` folder with production build.

**1.2 Your server is already configured:**
```javascript
// In server.js - already serves frontend + API on same port
app.use(express.static(distPath));
app.use("/api/projects", projectRoutes);
```

### Step 2: Create Hostinger Node.js App

1. **Login to Hostinger Control Panel**
   - Go to https://www.hostinger.com

2. **Go to Hosting → Applications (or Node.js)**

3. **Click: Create New Application**
   ```
   Node.js Version: 18 or higher
   Environment: Production
   ```

4. **You'll get:**
   - SSH credentials (save these!)
   - App URL (like: propz-xyz.hostigerapp.com)
   - App Directory (like: /home/username/applications/propz-xyz)

### Step 3: Upload Your Files via SSH/Git

**Option A: Using Git (Easiest)**
```bash
# From your local machine:
cd /Users/amareshangadi/Desktop/propz-platform

# Initialize git if not done
git init
git add .
git commit -m "Initial commit"

# Push to GitHub (create a repo first)
git remote add origin https://github.com/YOUR_USERNAME/propz-platform.git
git push -u origin main

# On Hostinger (via SSH):
ssh username@hostname
cd /home/username/applications/propz-xyz
git clone https://github.com/YOUR_USERNAME/propz-platform.git .
```

**Option B: Using SCP (Direct Upload)**
```bash
# From your local machine - upload entire project:
scp -r /Users/amareshangadi/Desktop/propz-platform/* username@hostname:/home/username/applications/propz-xyz/
```

### Step 4: SSH into Hostinger & Install

```bash
# Connect to Hostinger
ssh username@hostname

# Navigate to app directory
cd /home/username/applications/propz-xyz

# Install dependencies
npm install

# Create .env file
cat > .env << EOF
NODE_ENV=production
PORT=3001
MONGODB_URI=
CORS_ORIGIN=https://your-domain.com
EOF
```

### Step 5: Start the Server

**Option A: Via Hostinger Control Panel (Recommended)**
- Go to Applications → Your App
- Click **Start**
- Hostinger automatically runs the server

**Option B: Via SSH**
```bash
cd /home/username/applications/propz-xyz
node server.js
```

### Step 6: Configure Domain

1. **Buy domain** (GoDaddy, Namecheap, or Hostinger)

2. **Point to Hostinger:**
   - Update nameservers to:
     ```
     ns1.hostinger.com
     ns2.hostinger.com
     ns3.hostinger.com
     ns4.hostinger.com
     ```

3. **Add domain in Hostinger:**
   - Control Panel → Domains
   - Add New Domain
   - Point to Node.js app

4. **Enable SSL (Hostinger does this automatically)**

### Result: You Have ✅
- **Frontend**: https://yourdomain.com/
- **Admin**: https://yourdomain.com/admin/login
- **API**: https://yourdomain.com/api/projects
- **All on ONE server and URL**

---

## OPTION 2: SEPARATE HOSTING (More Flexible)
**Frontend on Netlify/Vercel, Backend on Hostinger**

### Step 1: Deploy Backend to Hostinger
(Same as Option 1, Steps 2-6)

### Step 2: Deploy Frontend to Netlify (Free)

**2.1 Build frontend:**
```bash
cd /client
npm run build
```

**2.2 Create Netlify account:**
- Go to https://netlify.com
- Sign up with GitHub

**2.3 Connect GitHub repo:**
- Click "New site from Git"
- Select your repo
- Set build command: `npm run build` (in /client)
- Set publish directory: `dist`
- Deploy

**2.4 Configure environment variables in Netlify:**
- Site settings → Build & deploy → Environment
- Add: `VITE_API_URL=https://your-hostinger-domain.com`

### Result: You Have ✅
- **Frontend**: https://yoursitename.netlify.app (or custom domain)
- **Backend**: https://yourdomain.com/api/projects (Hostinger)
- **Admin**: https://yoursitename.netlify.app/admin/login

---

## OPTION 3: SEPARATE HOSTING WITH CUSTOM DOMAINS
**Each on different Hostinger servers with custom domain**

### Backend on Hostinger Server 1:
```
https://api.yourdomain.com
```

### Frontend on Hostinger Server 2:
```
https://www.yourdomain.com  or  https://yourdomain.com
```

Use subdomains to separate them.

---

## QUICK COMPARISON

| Feature | Option 1 (Integrated) | Option 2 (Netlify) | Option 3 (Separate) |
|---------|----------------------|-------------------|-------------------|
| **Cost** | Cheapest (1 plan) | Free + Backend | 2 plans |
| **Setup** | Easiest | Medium | Complex |
| **Domain** | One domain | Subdomain + Netlify | Multiple domains |
| **Scalability** | Good | Best (Netlify CDN) | Best |
| **CORS** | Simple | Need backend config | Simple |
| **Recommended** | ✅ YES | For high traffic | Enterprise |

---

## ACTUAL STEPS - OPTION 1 (RECOMMENDED)

### Your Exact Steps:

**STEP 1: Build frontend** (on your Mac)
```bash
cd /Users/amareshangadi/Desktop/propz-platform/client
npm run build
```

**STEP 2: Create Hostinger Node.js App**
- Login to Hostinger
- Create Node.js application
- Save SSH details

**STEP 3: Upload project** (on your Mac)
```bash
scp -r /Users/amareshangadi/Desktop/propz-platform/* \
  your_username@your-server.hostinger.com:/home/your_user/applications/your_app/
```

**STEP 4: SSH into Hostinger**
```bash
ssh your_username@your-server.hostinger.com
cd /home/your_user/applications/your_app
npm install
```

**STEP 5: Create .env file**
```bash
nano .env
```
Add:
```
NODE_ENV=production
PORT=3001
CORS_ORIGIN=https://yourdomain.com
```
Save (Ctrl+O, Enter, Ctrl+X)

**STEP 6: Start server**
- Via control panel: Click Start
- Or: `node server.js`

**STEP 7: Add domain**
- Hostinger control panel
- Point domain to app
- Enable SSL

**STEP 8: Test**
```bash
curl https://yourdomain.com/api/projects
curl https://yourdomain.com/admin/login
```

---

## WHAT HAPPENS AFTER DEPLOYMENT

### Your server.js handles EVERYTHING:

```javascript
// ✅ Serves React frontend
app.use(express.static(distPath));

// ✅ Serves API
app.use("/api/projects", projectRoutes);

// ✅ SPA routing (treats all routes as React)
app.get("*", (req, res) => {
  res.sendFile(path.join(distPath, "index.html"));
});
```

So when someone visits:
- `https://yourdomain.com/` → React frontend loads
- `https://yourdomain.com/projects` → React handles (SPA)
- `https://yourdomain.com/admin/login` → React handles (SPA)
- `https://yourdomain.com/api/projects` → API responds with data

---

## COMMON ISSUES & FIXES

### Issue 1: "Cannot find module"
```bash
# Solution: Install dependencies
npm install
```

### Issue 2: "Port already in use"
```bash
# Solution: Kill existing process
lsof -i :3001
kill -9 PID
node server.js
```

### Issue 3: CORS errors
**In .env file, update CORS_ORIGIN:**
```
CORS_ORIGIN=https://yourdomain.com
```

### Issue 4: Frontend shows blank page
```bash
# Make sure build exists
ls -la client/dist/

# If not, rebuild
cd client && npm run build
```

### Issue 5: API returning 404
```bash
# Check if server is running
curl http://localhost:3001/api/health
```

---

## DATABASE CONFIGURATION (Optional)

### Currently using: In-Memory Store
- ✅ 28 projects in `/server/db/inMemoryStore.js`
- ❌ Lost on server restart

### Switch to MongoDB (Permanent Storage):

**1. Get MongoDB Atlas URL:**
- Go to https://mongodb.com/atlas
- Create free cluster
- Get connection string: `mongodb+srv://user:pass@cluster.mongodb.net/propz`

**2. Add to .env on Hostinger:**
```
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/propz
```

**3. Server automatically uses it:**
```javascript
// In server.js - already configured
const conn = await connectDB();
```

---

## AFTER DEPLOYMENT - ADMIN LOGIN

**Access admin dashboard:**
```
https://yourdomain.com/admin/login
```

**Credentials:**
```
Email: <set-via-ADMIN_EMAIL>
Password: <set-via-ADMIN_PASSWORD>
```

**From admin dashboard you can:**
- ✅ View all 28 projects
- ✅ Add new projects
- ✅ Edit projects
- ✅ Delete projects
- ✅ All changes saved to database/in-memory store

---

## MONITORING & LOGS

### Check server logs on Hostinger:
```bash
ssh your_user@your-server
cd /home/your_user/applications/your_app

# View logs (last 20 lines)
tail -20 server.log

# Watch logs in real-time
tail -f server.log
```

### Monitor with curl:
```bash
# API health check
curl https://yourdomain.com/api/health

# Get projects
curl https://yourdomain.com/api/projects | jq '.count'
```

---

## FINAL CHECKLIST BEFORE GOING LIVE

- [ ] Frontend built: `npm run build` in /client
- [ ] Files uploaded to Hostinger
- [ ] Dependencies installed: `npm install`
- [ ] .env file created with correct values
- [ ] Server started via Hostinger control panel
- [ ] Domain added and pointing to app
- [ ] SSL enabled (automatic)
- [ ] API responds: `curl https://yourdomain.com/api/projects`
- [ ] Frontend loads: `curl https://yourdomain.com/`
- [ ] Admin login works: `https://yourdomain.com/admin/login`
- [ ] All routes functional

---

## RECOMMENDED: OPTION 1 - INTEGRATED

**Why?**
✅ Single domain (https://yourdomain.com)
✅ No CORS complexity
✅ Cheaper ($5-7/month)
✅ Easier to manage
✅ Your server already configured for this

**Just:**
1. Build frontend
2. Upload to Hostinger
3. Install dependencies
4. Click Start
5. Add domain
6. Done! 🚀

---

**Need Help?**
- Check `/Users/amareshangadi/Desktop/propz-platform/DEPLOYMENT_GUIDE.md` for detailed info
- Check `/Users/amareshangadi/Desktop/propz-platform/DEPLOYMENT_CHECKLIST.md` for current status
