# Hostinger - Exact Copy-Paste Commands

## STEP 1: Build Frontend (On Your Mac)

```bash
cd /Users/amareshangadi/Desktop/propz-platform/client
npm run build
```

**Wait for it to complete. You should see:**
```
✓ built in X.XXs
```

---

## STEP 2: Create Hostinger App

1. Go to https://www.hostinger.com
2. Login to your account
3. Find **Applications** or **Hosting** section
4. Click **Create New Application**
5. Choose:
   - Node.js Version: **18** or higher
   - Environment: **Production**
6. Click Create
7. **SAVE THESE (you'll need them):**
   - Your app URL: `xxx-xxx-xxx.hostigerapp.com`
   - SSH username: `your_username`
   - SSH hostname: `your-server.hostinger.com`
   - App path: `/home/your_user/applications/your_app`

---

## STEP 3: Upload Your Files

**Replace these with your actual values:**
- `USERNAME` = your Hostinger username
- `HOSTNAME` = your Hostinger hostname
- `APP_PATH` = your app path

**Run this on your Mac:**

```bash
# Navigate to project
cd /Users/amareshangadi/Desktop/propz-platform

# Upload everything
scp -r . USERNAME@HOSTNAME:APP_PATH/
```

**Example:**
```bash
scp -r . john@propz-123.hostinger.com:/home/john/applications/propz-app/
```

---

## STEP 4: SSH Into Hostinger

**Replace USERNAME and HOSTNAME with your actual values:**

```bash
ssh USERNAME@HOSTNAME
```

**Example:**
```bash
ssh john@propz-123.hostinger.com
```

You should see a prompt like:
```
john@propz-server:~$
```

---

## STEP 5: Install Dependencies

**Run these commands on Hostinger:**

```bash
# Go to your app directory
cd APP_PATH
cd /home/john/applications/propz-app/  # (example)

# Install all dependencies
npm install
```

Wait for completion (takes 1-2 minutes). Should see:
```
added X packages in X.XXs
```

---

## STEP 6: Create .env File

**Still on Hostinger, create the .env file:**

```bash
cat > .env << 'EOF'
NODE_ENV=production
PORT=3001
CORS_ORIGIN=https://yourdomain.com
EOF
```

Replace `https://yourdomain.com` with your actual domain.

**Verify it was created:**
```bash
cat .env
```

---

## STEP 7: Start Your Server

**Option A: Via Hostinger Control Panel (RECOMMENDED)**
1. Go back to Hostinger.com
2. Go to Applications
3. Find your app
4. Click **Start**

**Option B: Via SSH (if needed)**
```bash
# Still in your app directory
node server.js

# You should see:
# ✅ Server running on port 3001
# ✅ Client dist folder exists: true
```

---

## STEP 8: Add Your Domain

1. Go to Hostinger Control Panel
2. Go to **Domains**
3. Click **Add Domain** (or **Connect Domain**)
4. Select your Node.js app
5. Point nameservers if needed
6. Wait for DNS to propagate (up to 24 hours, usually 5 mins)

---

## STEP 9: Enable SSL

1. In Hostinger, go to Domains
2. Find your domain
3. SSL Certificate: Should say **Active** (auto-enabled)
4. Change your site to HTTPS in Hostinger settings if needed

---

## STEP 10: Test Your Site

**Once domain is pointing and SSL is active:**

### Test API
```bash
curl https://yourdomain.com/api/projects
```
**You should see:**
```json
{
  "success": true,
  "count": 28,
  "data": [...]
}
```

### Test Frontend
```bash
curl https://yourdomain.com | head -20
```
**You should see HTML starting with `<!DOCTYPE html>`**

### Test Admin
```bash
curl https://yourdomain.com/admin/login | head -20
```
**You should see React HTML**

---

## ONGOING COMMANDS

### Check if server is running
```bash
ssh USERNAME@HOSTNAME
cd APP_PATH
ps aux | grep "node server.js"
```

### View server logs
```bash
ssh USERNAME@HOSTNAME
cd APP_PATH
tail -f server.log
```
(Press Ctrl+C to exit)

### Restart server
```bash
ssh USERNAME@HOSTNAME
cd APP_PATH
pkill -f "node server.js"
node server.js &
```

### Upload new files after changes
```bash
cd /Users/amareshangadi/Desktop/propz-platform
scp -r . USERNAME@HOSTNAME:APP_PATH/
```

---

## DATABASE - If You Want Permanent Storage

### Create MongoDB Atlas Account
1. Go to https://mongodb.com/atlas
2. Create free account
3. Create a cluster
4. Get connection string: `mongodb+srv://user:pass@cluster.mongodb.net/propz`

### Update .env on Hostinger
```bash
ssh USERNAME@HOSTNAME
cd APP_PATH
nano .env
```

**Add this line:**
```
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/propz
```

Press Ctrl+O, Enter, Ctrl+X to save.

**Restart server:**
```bash
pkill -f "node server.js"
node server.js
```

---

## ADMIN LOGIN

**Once your site is live:**

1. Go to `https://yourdomain.com/admin/login`
2. Enter:
   - Email: `<set-via-ADMIN_EMAIL>`
   - Password: `<set-via-ADMIN_PASSWORD>`
3. Click Login
4. See your 28 projects
5. Add/Edit/Delete projects

---

## QUICK REFERENCE - Your Values

```
Your Hostinger Username:    _________________
Your Hostinger Hostname:    _________________
Your App Path:              _________________
Your App URL:               _________________
Your Domain:                _________________
Your Domain Nameservers:    ns1.hostinger.com
                            ns2.hostinger.com
                            ns3.hostinger.com
                            ns4.hostinger.com
```

---

## FULL DEPLOYMENT TIMELINE

| Step | Time | Command |
|------|------|---------|
| Build frontend | 2 min | `npm run build` |
| Create Hostinger app | 1 min | Via control panel |
| Upload files | 3 min | `scp -r ...` |
| Install dependencies | 2 min | `npm install` |
| Configure .env | 1 min | `cat > .env` |
| Start server | 1 min | Click Start |
| Add domain | 2 min | Via control panel |
| Wait for DNS | 5-30 min | Just wait |
| Test | 2 min | `curl ...` |
| **TOTAL** | **~20-45 min** | **🚀 LIVE!** |

---

## TROUBLESHOOTING

### "npm: command not found"
```bash
# Node.js not installed on Hostinger
# Contact Hostinger support or use their control panel to install
```

### "Cannot find module"
```bash
# Dependencies not installed
npm install
```

### "EADDRINUSE: address already in use"
```bash
# Another process on port 3001
lsof -i :3001
kill -9 PID
```

### "Blank page on yourdomain.com"
```bash
# Frontend not built or not in dist folder
npm run build
ls -la client/dist/
```

### "API returns 404"
```bash
# Backend not running
node server.js

# Or check logs
cat server.log
```

### "CORS error"
```bash
# Update .env CORS_ORIGIN with your actual domain
nano .env
# Change CORS_ORIGIN to your domain
# Restart: pkill -f "node server.js" && node server.js
```

---

## WHEN SOMETHING BREAKS

**1. Check if server is running:**
```bash
ssh USERNAME@HOSTNAME
cd APP_PATH
ps aux | grep "node"
```

**2. View logs:**
```bash
tail -30 server.log
```

**3. Restart:**
```bash
pkill -f "node server.js"
node server.js > server.log 2>&1 &
```

**4. Test API:**
```bash
curl https://yourdomain.com/api/projects
```

---

## FINAL CHECKLIST ✅

- [ ] Frontend built on Mac
- [ ] Hostinger app created
- [ ] Files uploaded via scp
- [ ] npm install completed
- [ ] .env file created
- [ ] Server started
- [ ] Domain added to Hostinger
- [ ] DNS propagated (domain pointing)
- [ ] SSL enabled/active
- [ ] API responds with JSON
- [ ] Frontend loads (HTML)
- [ ] Admin login accessible
- [ ] All 28 projects visible

---

**You're ready! Just follow the steps above in order.** 🚀
