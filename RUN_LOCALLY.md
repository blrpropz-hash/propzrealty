# How to Run Propz Platform Locally

## Prerequisites
- Node.js (v16 or higher) - [Download](https://nodejs.org/)
- npm or yarn installed
- Terminal/Command Prompt access

## Quick Start (5 minutes)

### Step 1: Install Dependencies (First time only)

**Backend:**
```bash
cd /Users/amareshangadi/Desktop/propz-platform/server
npm install
```

**Frontend:**
```bash
cd /Users/amareshangadi/Desktop/propz-platform/client
npm install
```

### Step 2: Start Backend Server

Open a terminal and run:
```bash
cd /Users/amareshangadi/Desktop/propz-platform/server
node server.js
```

**Expected output:**
```
✓ Server running on http://localhost:5000
✓ API endpoints available at /api/projects, /api/admin, etc.
```

### Step 3: Start Frontend Development Server

Open a **new terminal** and run:
```bash
cd /Users/amareshangadi/Desktop/propz-platform/client
npm run dev
```

**Expected output:**
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  press h to show help
```

### Step 4: Open in Browser

Visit: **http://localhost:5173/**

## What You Can Do Now

| Feature | URL | Notes |
|---------|-----|-------|
| View Projects | `http://localhost:5173/` | See all 28+ projects |
| Project Details | Click on any project | Full project information |
| Admin Panel | `http://localhost:5173/admin/login` | Login & manage projects |
| Search/Filter | Homepage | Filter by area, type, status |
| Compare | Multiple projects | Side-by-side comparison |
| Shortlist | Click heart icon | Save favorite projects |
| Admin Dashboard | `/admin` (after login) | Manage all projects |

## Stopping the Servers

**To stop backend:**
```bash
# Press Ctrl + C in the backend terminal
```

**To stop frontend:**
```bash
# Press Ctrl + C in the frontend terminal
```

## Troubleshooting

### Backend won't start (Port 3001 in use)
```bash
# Find and kill process using port 3001
lsof -i :3001
kill -9 <PID>

# Then restart
node server.js
```

### Frontend won't start (Port 5173 in use)
```bash
# Try a different port
npm run dev -- --port 5174
```

### Dependencies issues
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

### API endpoints not responding
- Verify backend is running on port 3001
- Check `/tmp/server.log` for backend errors
- Ensure both terminals are still running

## Project Structure

```
propz-platform/
├── client/                 # Frontend (React + TypeScript)
│   ├── src/
│   │   ├── pages/         # Page components
│   │   ├── components/    # Reusable components
│   │   ├── services/      # API calls
│   │   └── lib/          # Utilities
│   ├── package.json
│   └── vite.config.ts
├── server/                 # Backend (Node.js + Express)
│   ├── controllers/        # Business logic
│   ├── routes/            # API endpoints
│   ├── models/            # Data schemas
│   ├── db/               # In-memory store
│   ├── package.json
│   └── server.js
└── admin/                  # Admin panel (if separate)
```

## Available Admin Credentials

Default admin login:
- **Username:** admin
- **Password:** password

(Or create new admin via database)

## Development Commands

### Frontend
```bash
# Development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run tests
npm run test
```

### Backend
```bash
# Start server
node server.js

# Server auto-restarts with changes (if using nodemon)
# Otherwise, restart manually after code changes
```

## Data

The application uses:
- **Default:** In-memory store with 28 pre-loaded projects
- **Optional:** MongoDB (not enabled by default)

To use MongoDB:
```bash
export USE_MONGODB=true
node server.js
```

## Features to Test

### Public Pages
- ✅ Homepage with project grid
- ✅ Project detail pages
- ✅ Search & filter projects
- ✅ Compare projects side-by-side
- ✅ Shortlist/favorite projects
- ✅ Responsive design (mobile, tablet, desktop)

### Admin Panel (`/admin/login`)
- ✅ Login to admin panel
- ✅ View all projects in dashboard
- ✅ Add new projects
- ✅ Edit existing projects
- ✅ Delete projects
- ✅ Manage amenities
- ✅ Add unit configurations

## Network Requests

The frontend makes requests to:
```
GET  /api/projects          - Get all projects
GET  /api/projects/:id      - Get single project
POST /api/projects          - Create project (requires auth)
PUT  /api/projects/:id      - Update project (requires auth)
DELETE /api/projects/:id    - Delete project (requires auth)
```

All requests go to `http://localhost:3001/api/`

## Performance Tips

1. **First Load:** May take 1-2 seconds (React bundle loading)
2. **Subsequent Loads:** Should be instant (caching)
3. **Images:** Lazy loaded from external sources
4. **Production Build:** Much faster than dev server

```bash
# Test production build locally
npm run build
npm run preview  # Serves dist/ folder
```

## Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| Blank page | Check browser console for errors, verify backend running |
| API errors | Check network tab, verify port 3001 is accessible |
| Styling broken | Clear cache: `Ctrl+Shift+R` (Firefox/Chrome) |
| Data not updating | Verify backend is still running |
| Slow performance | Check browser dev tools for network/console errors |

## Get Help

1. **Check the logs:**
   - Frontend: Browser Dev Tools (F12)
   - Backend: Terminal output
   - Backend file: `/tmp/server.log`

2. **Restart everything:**
   ```bash
   # Kill all node processes
   pkill -f node
   
   # Start fresh
   cd server && node server.js &
   cd client && npm run dev
   ```

3. **Reset database (in-memory):**
   ```bash
   # Backend automatically resets on restart
   # Restart server.js to reload 28 default projects
   ```

---

You're now ready to develop and test the Propz Platform locally! 🚀

