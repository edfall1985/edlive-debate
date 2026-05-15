# edLive Backend Deployment Guide

## deployment.digtri.com

### Prerequisites
1. Node.js 18+
2. Supabase account
3. Vercel account (recommended) or any hosting

---

## Step 1: Supabase Setup

### 1.1 Create Supabase Project
1. Go to https://supabase.com
2. Create new project: `edlive-debate`
3. Get your `Project URL` and `anon key`

### 1.2 Run Database Schema
1. Go to Supabase SQL Editor
2. Copy content from `supabase/schema.sql`
3. Run the SQL to create all tables

### 1.3 Configure Storage
1. Go to Storage in Supabase dashboard
2. Create new bucket: `media`
3. Set as public bucket

### 1.4 Get API Keys
- `NEXT_PUBLIC_SUPABASE_URL`: Your project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Settings → API → anon key
- `SUPABASE_SERVICE_ROLE_KEY`: Settings → API → service_role key (keep secret!)

---

## Step 2: Frontend Setup

The frontend is in the root directory (`index.html`). For production:

### Option A: Simple Hosting (Netlify/Vercel)
1. Create `dist/` folder with built assets
2. Upload to Netlify or Vercel

### Option B: Integrate with Backend
The backend can serve the frontend. Copy `index.html` to `backend/src/app/page.tsx`

---

## Step 3: Backend Setup

### 3.1 Install Dependencies
```bash
cd backend
npm install
```

### 3.2 Environment Variables
Create `.env.local`:
```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# OpenAI (for AI features)
OPENAI_API_KEY=sk-...

# App Config
NEXT_PUBLIC_APP_URL=https://debat.digtri.com
NODE_ENV=production
```

### 3.3 Build & Run
```bash
npm run build
npm start
```

---

## Step 4: Deployment to Vercel

### 4.1 Connect to Vercel
1. Go to https://vercel.com
2. Import from GitHub or upload
3. Select `backend` folder as root

### 4.2 Configure Environment
Add all environment variables in Vercel dashboard

### 4.3 Deploy
Vercel will automatically build and deploy

---

## Step 5: Custom Domain (debat.digtri.com)

### 5.1 Vercel Domain Setup
1. Go to Vercel Dashboard → Your Project → Settings → Domains
2. Add `debat.digtri.com`
3. Update DNS records as instructed

### 5.2 SSL
Vercel provides automatic SSL via Let's Encrypt

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/debates` | List debates |
| POST | `/api/debates` | Create debate |
| GET | `/api/debates/[id]` | Get debate details |
| PATCH | `/api/debates/[id]` | Update debate status |
| POST | `/api/voting` | Submit vote |
| GET | `/api/voting?debate_id=` | Get vote summary |
| GET | `/api/comments?debate_id=` | Get comments |
| POST | `/api/comments` | Submit comment |
| POST | `/api/ai/summary` | Generate AI summary |
| GET | `/api/media?debate_id=` | Get media board |
| POST | `/api/media` | Upload media |
| GET | `/api/participants?debate_id=` | Get submissions |
| POST | `/api/participants` | Submit question/challenge |
| GET | `/api/sessions/timer?debate_id=` | Get timer |
| POST | `/api/sessions/timer` | Control timer |

---

## Real-time Subscriptions

Use Supabase client to subscribe:
```javascript
const channel = supabase
  .channel('votes:debate-id')
  .on('postgres_changes', {
    event: 'INSERT',
    table: 'votes',
    filter: 'debate_id=eq.debate-id'
  }, (payload) => {
    console.log('New vote:', payload.new);
  })
  .subscribe();
```

---

## Monitoring

### Vercel Dashboard
- Function logs
- Performance metrics
- Error tracking

### Supabase Dashboard
- Database usage
- Realtime connections
- Storage usage

---

## Troubleshooting

### CORS Issues
Add headers in `next.config.js`:
```javascript
async headers() {
  return [
    {
      source: '/api/:path*',
      headers: [
        { key: 'Access-Control-Allow-Origin', value: '*' },
      ],
    },
  ];
}
```

### Build Errors
```bash
npm run build  # Check for errors
npm run lint   # Check linting
```

### Database Connection
Verify `.env.local` has correct Supabase URL and keys

---

## Production Checklist

- [ ] Supabase project created and configured
- [ ] Database schema applied
- [ ] Storage bucket created
- [ ] Environment variables set in Vercel
- [ ] Domain connected (debat.digtri.com)
- [ ] SSL certificate active
- [ ] API endpoints tested
- [ ] Real-time subscriptions working
- [ ] AI features configured (optional)
- [ ] Monitoring set up