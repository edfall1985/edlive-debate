# edLive Deployment Guide

## live.digtri.com

---

## Step 1: Database Setup (MySQL)

### 1.1 Run SQL Schema
1. Login ke phpMyAdmin (153.92.15.62)
2. Select database: `u253037503_sso_db`
3. Import file: `backend/sql/schema.sql`

**ATAU jalankan manual di SQL Editor:**

```sql
CREATE DATABASE IF NOT EXISTS edlive_db CHARACTER SET utf8mb4;
USE edlive_db;

-- Copy paste isi schema.sql di sini
-- (Lihat file backend/sql/schema.sql)
```

### 1.2 Verify Tables
Pastikan tabel-tabel ini sudah dibuat:
- users
- debates
- speakers
- votes
- comments
- media
- timers
- ai_analysis
- participant_submissions
- typinger_challenges

---

## Step 2: GitHub Setup

### 2.1 Create GitHub Repository
1. Buka https://github.com/new
2. Repository name: `edlive-debate`
3. Description: "edLive Debate Platform - live.digtri.com"
4. Choose: Public
5. Klik "Create repository"

### 2.2 Initialize Git di Local
```bash
cd C:\xampp\htdocs\edLive

# Initialize git
git init

# Add all files
git add .

# Initial commit
git commit -m "Initial commit: edLive Debate Platform"

# Add remote (ganti URL dengan repo kamu)
git remote add origin https://github.com/YOUR_USERNAME/edlive-debate.git

# Push to GitHub
git branch -M main
git push -u origin main
```

---

## Step 3: Hostinger Setup

### 3.1 Enable Node.js
1. Login ke hPanel: https://hpanel.hostinger.com
2. Go to **Websites** → **your domain**
3. Navigate to **Node.js** section
4. Enable Node.js
5. Select Node version: **20.x**

### 3.2 Configure Node.js App
1. In Node.js settings:
   - Application root: `/` (root)
   - Application startup file: `server.js` (Next.js default)
   - Package manager: **npm**
   - Build command: `npm run build`
   - Start command: `npm start`

### 3.3 Connect GitHub
1. In Node.js section, find **Git** tab
2. Connect your GitHub repository
3. Select branch: **main**

### 3.4 Set Environment Variables
Go to **Environment Variables** in hPanel and add:

```
DB_HOST=153.92.15.62
DB_USER=u253037503_sso_user
DB_PASSWORD=
DB_NAME=edlive_db
JWT_SECRET=your-secret-key-here
SSO_API_URL=https://digtri.com/api
SSO_API_KEY=
GEMINI_API_KEY=
NEXT_PUBLIC_APP_URL=https://live.digtri.com
NODE_ENV=production
```

### 3.5 Deploy
1. Klik **Deploy** button
2. Tunggu proses build (~2-5 menit)
3. Setelah deploy selesai, app akan running

---

## Step 4: Domain Setup (live.digtri.com)

### 4.1 Add Domain
1. Di hPanel, go to **Domains**
2. Add domain: `live.digtri.com`
3. Point ke hosting kamu

### 4.2 SSL Certificate
1. Di hPanel, go to **SSL Certificates**
2. AutoSSL akan otomatis terinstall
3. Atau manual: Let's Encrypt free

### 4.3 Pointing
Pastikan DNS record sudah benar:
- A Record: `@` → `your-server-ip`

---

## Step 5: Verify Deployment

### 5.1 Test API
```bash
# Test debates endpoint
curl https://live.digtri.com/api/debates

# Test voting endpoint  
curl https://live.digtri.com/api/voting?debate_id=1
```

### 5.2 Test Frontend
Buka: https://live.digtri.com

---

## File Structure After Deploy

```
edlive-debate/
├── backend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── api/
│   │   │   │   ├── auth/
│   │   │   │   ├── debates/
│   │   │   │   ├── media/
│   │   │   │   ├── voting/
│   │   │   │   ├── comments/
│   │   │   │   ├── timer/
│   │   │   │   └── ai/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   └── globals.css
│   │   ├── lib/
│   │   │   ├── db.ts        # MySQL connection
│   │   │   └── auth.ts      # Auth + SSO
│   │   └── types/
│   │       └── index.ts
│   ├── sql/
│   │   └── schema.sql       # MySQL schema
│   ├── package.json
│   ├── next.config.js
│   ├── tailwind.config.js
│   └── .env.example
```

---

## Troubleshooting

### Build Failed
```bash
# Clear cache and rebuild
rm -rf .next
npm run build
```

### Database Connection Error
- Verify DB credentials in environment variables
- Check if MySQL is accessible from Node.js server
- Try: `telnet 153.92.15.62 3306`

### 502 Error
- Node.js app might not have started
- Check logs in hPanel → Node.js → Logs
- Verify `npm start` command works

### SSL Error
- Wait 5-10 minutes for SSL to provision
- Or manually install Let's Encrypt

---

## Maintenance

### Update Code
1. Push changes to GitHub
2. Hostinger auto-deploy (or manual redeploy)
3. Clear browser cache

### View Logs
```
hPanel → Websites → [your site] → Node.js → Logs
```

### Database Backup
```bash
# Export via phpMyAdmin
# Or mysqldump:
mysqldump -h 153.92.15.62 -u u253037503_sso_user -p edlive_db > backup.sql
```

---

## Quick Commands Reference

```bash
# Development (local)
cd backend
npm install
npm run dev

# Build (production test)
npm run build

# Deploy (after git push)
# Automatic via Hostinger Git integration
```

---

## Support

If issues:
1. Check Node.js logs in hPanel
2. Verify environment variables
3. Test API endpoints directly
4. Check database connectivity

---

**Created:** May 2026
**Platform:** Next.js 14 + MySQL + Hostinger
**Domain:** live.digtri.com