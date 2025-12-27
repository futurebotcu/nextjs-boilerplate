# Tanış Production Deployment Checklist

## Pre-Deployment

### 1. Environment Variables (Vercel)

**Zorunlu:**
- ✅ `ADMIN_USER` - Admin panel kullanıcı adı
- ✅ `ADMIN_PASS` - Admin panel şifresi (güçlü şifre kullan!)
- ✅ `NEXT_PUBLIC_SITE_URL` - Production URL (`https://tanis.to`)

**Opsiyonel (gelecek):**
- `DATABASE_URL` - Veritabanı bağlantısı (waitlist için)
- `VERCEL_BLOB_READ_WRITE_TOKEN` - Video upload için (doğrulama)

### 2. Waitlist Storage Uyarısı ⚠️

**Önemli:** Vercel'de dosya yazma **kalıcı değildir**. Her deployment'ta dosyalar sıfırlanır.

**Çözümler:**

#### A) Supabase (Önerilen - MVP için)
```bash
# Supabase projesi oluştur: https://supabase.com
# .env.local:
DATABASE_URL=postgresql://...
SUPABASE_URL=https://...
SUPABASE_ANON_KEY=...
```

**Migration:** `data/waitlist.jsonl` → Supabase'e import et

#### B) Vercel Postgres
```bash
npm install @vercel/postgres
# Vercel dashboard'dan Postgres ekle
```

#### C) Vercel KV (Redis)
```bash
npm install @vercel/kv
# Key-value store (basit, hızlı)
```

#### D) Geçici Çözüm (Sadece Test)
- Waitlist'i her deployment öncesi manuel olarak yedekle
- `data/waitlist.jsonl` → CSV export → Google Sheets

### 3. Code Checklist

- ✅ `npm run build` hatasız çalışıyor mu?
- ✅ `npm run start` (production mode) test edildi mi?
- ✅ Admin panel (`/admin/waitlist`) erişilebilir mi?
- ✅ SEO metadata doğru mu? (`app/layout.tsx`)
- ✅ `/privacy` sayfası açılıyor mu?
- ✅ Rate limiting çalışıyor mu?

### 4. Security

- ✅ `.env.local` commit edilmedi mi? (`.gitignore` kontrol et)
- ✅ Admin şifresi güçlü mü? (min 12 karakter, özel karakter)
- ✅ CORS ayarları doğru mu? (varsayılan: same-origin)
- ✅ Rate limiting aktif mi? (30 req/10dk)

---

## Deployment (Vercel)

### 1. Vercel Projesi Oluştur

```bash
# Vercel CLI kur (opsiyonel)
npm install -g vercel

# Deploy
vercel

# Production deploy
vercel --prod
```

**Veya:** GitHub'a push → Vercel otomatik deploy

### 2. Environment Variables Ekle

Vercel Dashboard → Settings → Environment Variables:
```
ADMIN_USER=admin
ADMIN_PASS=güçlü-şifre-buraya
NEXT_PUBLIC_SITE_URL=https://tanis.to
```

### 3. Domain Ayarları

Vercel Dashboard → Domains:
- `tanis.to` ekle
- DNS ayarlarını güncelle (A/CNAME records)

---

## Post-Deployment

### 1. Smoke Tests

- ✅ Ana sayfa açılıyor mu? (`https://tanis.to`)
- ✅ Waitlist form çalışıyor mu?
- ✅ Admin panel korumalı mı? (`https://tanis.to/admin/waitlist`)
- ✅ Privacy sayfası açılıyor mu? (`https://tanis.to/privacy`)

### 2. Monitoring

**Vercel Analytics:**
- Zaten otomatik aktif
- Dashboard'dan pageviews, Core Web Vitals izle

**Error Tracking (opsiyonel):**
- Sentry: `npm install @sentry/nextjs`
- Vercel Logs: Dashboard → Logs

### 3. Backup Plan

**Waitlist verileri:**
- CSV export düzenli olarak yap (haftada 1)
- Google Sheets veya Excel'e kaydet

---

## Known Issues

### ⚠️ Waitlist Dosya Storage

**Problem:** `data/waitlist.jsonl` Vercel'de kalıcı değil

**Geçici Çözüm:**
1. Her gün CSV export yap (`/api/admin/waitlist/csv`)
2. Manuel olarak Google Sheets'e aktar

**Kalıcı Çözüm:**
- Supabase veya Vercel Postgres kullan
- Migration script yaz: JSONL → DB

### ⚠️ Rate Limiting (Memory-based)

**Problem:** Memory-based rate limit, serverless'te her instance'da sıfırlanır

**Çözüm:**
- Vercel KV (Redis) kullan
- `@upstash/ratelimit` paketi önerilir

---

## Production Checklist Summary

### Before Deploy
- [ ] `npm run build` başarılı
- [ ] Environment variables hazır
- [ ] Admin şifresi güçlü
- [ ] `.env.local` commit edilmedi

### During Deploy
- [ ] Vercel projesi oluşturuldu
- [ ] Environment variables eklendi
- [ ] Domain bağlandı (DNS ayarları)

### After Deploy
- [ ] Ana sayfa test edildi
- [ ] Waitlist form çalışıyor
- [ ] Admin panel korumalı
- [ ] CSV export test edildi
- [ ] İlk waitlist yedek alındı

### Next Steps (Immediate - Production Ready)
- [ ] **Waitlist → Database migration** (bkz. `db-migration-plan.md`)
  - [ ] Supabase projesi oluştur
  - [ ] Schema oluştur + RLS policies
  - [ ] Next.js routes güncelle (lib/supabase.ts)
  - [ ] Mevcut JSONL verilerini import et
  - [ ] Vercel env: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
- [ ] **Email confirmation** (bkz. `email-integration-plan.md`)
  - [ ] Resend hesabı + domain verify (tanis.to)
  - [ ] React Email template oluştur
  - [ ] Waitlist API'ye email gönderimi ekle
  - [ ] Vercel env: RESEND_API_KEY
- [ ] **Rate limiting → Redis** (Vercel KV)
  - [ ] `@upstash/ratelimit` kur
  - [ ] Memory-based rate limit kaldır
- [ ] **Error tracking** (Sentry)
  - [ ] `@sentry/nextjs` kur
  - [ ] Vercel env: SENTRY_DSN

---

## Deployment Commands

```bash
# Local build test
npm run build

# Local production test
npm run start

# Deploy to Vercel (preview)
vercel

# Deploy to production
vercel --prod

# Environment variables ayarla
vercel env add ADMIN_USER
vercel env add ADMIN_PASS
vercel env add NEXT_PUBLIC_SITE_URL
```

---

## Support

Deployment sorunları için:
- Vercel Docs: https://vercel.com/docs
- Next.js Docs: https://nextjs.org/docs
- Tanış ekip: hi@tanis.to
