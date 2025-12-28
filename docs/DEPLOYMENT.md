# Deployment Guide

This document provides instructions for deploying the Tanış waitlist application to production.

## Prerequisites

- Node.js 20+
- npm or yarn
- Environment variables configured
- (Production) HTTPS-enabled domain

## Environment Variables

Create a `.env.local` file in the project root (see `.env.example` for template):

```env
# REQUIRED - Admin credentials for /admin routes
ADMIN_USER=your_admin_username
ADMIN_PASS=your_secure_password

# OPTIONAL - Database path (default: data/waitlist.db)
WAITLIST_DB_PATH=data/waitlist.db

# OPTIONAL - Base URL for smoke tests
BASE_URL=http://localhost:3000
```

**Security Notes:**
- Never commit `.env.local` to git (already in `.gitignore`)
- Use strong, randomly generated passwords for production
- Store production secrets in your deployment platform's secret manager

## Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set environment variables:**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your credentials
   ```

3. **Run development server:**
   ```bash
   npm run dev
   ```

4. **Access the application:**
   - Waitlist form: http://localhost:3000
   - Admin panel: http://localhost:3000/admin/waitlist
   - Health check: http://localhost:3000/api/health

## Production Deployment

### Build and Start

```bash
# Install dependencies
npm ci

# Build for production
npm run build

# Start production server
npm start
```

The application will run on port 3000 by default.

### Production Checklist

- [ ] Set `ADMIN_USER` and `ADMIN_PASS` environment variables
- [ ] Configure `WAITLIST_DB_PATH` if using custom database location
- [ ] Ensure database directory is writable
- [ ] Enable HTTPS (required for production)
- [ ] Set up database backups (SQLite file backups)
- [ ] Configure reverse proxy (nginx, Caddy, or similar)
- [ ] Set up process manager (pm2, systemd, or Docker)
- [ ] Configure firewall rules
- [ ] Monitor disk space (SQLite database grows over time)

### Health Check

The application provides a health endpoint at `/api/health`:

```bash
curl http://localhost:3000/api/health
# Response: {"ok":true,"time":"2024-01-15T12:34:56.789Z"}
```

Use this endpoint for:
- Load balancer health checks
- Container orchestration readiness probes
- Monitoring and alerting

### GitHub Actions CI

The repository includes a CI workflow (`.github/workflows/ci.yml`) that:
1. Runs on every push and pull request to `main`
2. Installs dependencies and runs linter
3. Builds the application
4. Starts the server and waits for health check
5. Runs smoke tests against the live server

**Required GitHub Secrets:**
- `ADMIN_USER` - Admin username for smoke tests
- `ADMIN_PASS` - Admin password for smoke tests

To add secrets:
1. Go to repository Settings → Secrets and variables → Actions
2. Click "New repository secret"
3. Add `ADMIN_USER` and `ADMIN_PASS`

## Smoke Testing

The application includes an automated smoke test script (`scripts/smoke-waitlist.mjs`).

### Run Locally

```bash
# Set environment variables
export ADMIN_USER=admin
export ADMIN_PASS=yourpassword
export BASE_URL=http://localhost:3000

# Start the server (in another terminal)
npm start

# Run smoke tests
node scripts/smoke-waitlist.mjs
```

### Run Against Production

```bash
export ADMIN_USER=your_prod_admin
export ADMIN_PASS=your_prod_password
export BASE_URL=https://your-domain.com

node scripts/smoke-waitlist.mjs
```

The smoke test validates:
- Waitlist entry creation (POST /api/waitlist)
- Duplicate detection
- CSV export with Basic Auth (GET /api/admin/waitlist/csv)
- Authentication requirements

## Database Management

### SQLite Database Location

Default: `data/waitlist.db`

To change:
```env
WAITLIST_DB_PATH=/custom/path/to/database.db
```

### Backup Strategy

**Automated backups (recommended for production):**

```bash
# Cron job example (daily at 2 AM)
0 2 * * * cp /path/to/data/waitlist.db /path/to/backups/waitlist-$(date +\%Y\%m\%d).db
```

**Manual backup:**

```bash
cp data/waitlist.db data/waitlist-backup-$(date +%Y%m%d).db
```

### Export Data

Download CSV via admin panel:
1. Navigate to http://localhost:3000/admin/waitlist
2. Click "CSV İndir" button
3. Authenticate with admin credentials

Or via API:
```bash
curl -u admin:password http://localhost:3000/api/admin/waitlist/csv > waitlist.csv
```

## Platform-Specific Guides

### Vercel / Netlify / Edge Platforms

⚠️ **Warning:** This application uses SQLite, which requires a persistent filesystem. Serverless/edge platforms typically do NOT support persistent file storage.

**Options:**
1. Use a VPS/dedicated server instead
2. Migrate to a managed database (Turso, Neon, PlanetScale)
3. Use Vercel/Netlify for frontend only, separate backend on VPS

### VPS Deployment (Ubuntu/Debian)

1. **Install Node.js:**
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```

2. **Clone and build:**
   ```bash
   git clone <your-repo-url>
   cd tanis
   npm ci
   npm run build
   ```

3. **Set up environment:**
   ```bash
   cp .env.example .env.local
   nano .env.local  # Edit credentials
   ```

4. **Install PM2 (process manager):**
   ```bash
   sudo npm install -g pm2
   pm2 start npm --name "tanis" -- start
   pm2 save
   pm2 startup  # Follow instructions to enable auto-restart
   ```

5. **Configure nginx (reverse proxy):**
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;

       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       }
   }
   ```

6. **Enable HTTPS with Certbot:**
   ```bash
   sudo apt-get install certbot python3-certbot-nginx
   sudo certbot --nginx -d your-domain.com
   ```

### Docker Deployment

```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

# Create data directory for SQLite
RUN mkdir -p /app/data

EXPOSE 3000

CMD ["npm", "start"]
```

**docker-compose.yml:**
```yaml
version: '3.8'

services:
  tanis:
    build: .
    ports:
      - "3000:3000"
    environment:
      - ADMIN_USER=${ADMIN_USER}
      - ADMIN_PASS=${ADMIN_PASS}
      - WAITLIST_DB_PATH=/app/data/waitlist.db
    volumes:
      - ./data:/app/data
    restart: unless-stopped
```

## Monitoring and Maintenance

### Application Monitoring

- Health endpoint: `/api/health`
- Monitor response time and uptime
- Set up alerts for 5xx errors

### Database Monitoring

- Monitor database file size
- Set up disk space alerts
- Regular backup verification

### Security Updates

```bash
# Check for outdated dependencies
npm audit

# Update dependencies
npm update
npm audit fix
```

## Troubleshooting

### Server won't start

- Check environment variables are set
- Verify database directory is writable
- Check port 3000 is not in use
- Review server logs

### Authentication not working

- Verify `ADMIN_USER` and `ADMIN_PASS` are set
- Check browser is sending Basic Auth headers
- Test with curl:
  ```bash
  curl -u admin:password http://localhost:3000/api/admin/waitlist/csv
  ```

### Database errors

- Check `WAITLIST_DB_PATH` directory exists and is writable
- Verify SQLite database file permissions
- Try removing and reinitializing database

### CI workflow failing

- Verify GitHub Secrets are configured (`ADMIN_USER`, `ADMIN_PASS`)
- Check build logs in GitHub Actions tab
- Test locally with same commands in CI workflow

## Support

For issues and questions:
- Check existing GitHub issues
- Review application logs
- Test with smoke test script
- Verify environment configuration
