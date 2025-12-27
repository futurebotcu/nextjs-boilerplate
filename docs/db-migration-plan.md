# Tanış Waitlist: JSONL → Database Migration Planı

## Mevcut Durum (MVP)

**Dosya:** `data/waitlist.jsonl`
**Sorun:** Vercel'de dosya yazma kalıcı değil (her deploy'da sıfırlanır)
**Çözüm:** Supabase PostgreSQL'e geçiş

---

## Adım 1: Supabase Kurulum

### 1.1. Supabase Projesi Oluştur
```
1. https://supabase.com → New Project
2. Project Name: tanis-production
3. Database Password: <güçlü-şifre-buraya>
4. Region: Europe (Frankfurt) - en yakın
5. Pricing: Free tier (başlangıç için yeterli)
```

### 1.2. Environment Variables (.env.local)
```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...  # Server-only (admin işlemler için)
```

---

## Adım 2: Database Schema

### 2.1. Tablo Oluştur (Supabase SQL Editor)
```sql
-- Waitlist tablosu
CREATE TABLE waitlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('dating', 'bff', 'social')),
  ip TEXT,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Duplicate prevention
  CONSTRAINT unique_email_mode UNIQUE (email, mode)
);

-- Index for performance
CREATE INDEX idx_waitlist_created_at ON waitlist(created_at DESC);
CREATE INDEX idx_waitlist_mode ON waitlist(mode);

-- Row Level Security (RLS)
ALTER TABLE waitlist ENABLE ROW LEVEL SECURITY;

-- Public insert only (anon key)
CREATE POLICY "Anyone can insert waitlist entries" ON waitlist
  FOR INSERT
  WITH CHECK (true);

-- Service role can read all (admin panel)
CREATE POLICY "Service role can read all" ON waitlist
  FOR SELECT
  USING (auth.role() = 'service_role');
```

### 2.2. Migration Script (Optional)
```sql
-- Mevcut JSONL verilerini import et
-- Supabase Dashboard → Table Editor → Import CSV
-- veya psql ile:
\copy waitlist(email, mode, ip, user_agent, created_at)
FROM '/path/to/exported-waitlist.csv'
DELIMITER ',' CSV HEADER;
```

---

## Adım 3: Next.js Route Güncellemesi

### 3.1. Supabase Client Kur
```bash
npm install @supabase/supabase-js
```

### 3.2. Supabase Client Oluştur
**Dosya:** `lib/supabase.ts` (yeni)
```typescript
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Server-only client (admin işlemler)
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)
```

### 3.3. Waitlist API Route Güncelle
**Dosya:** `app/api/waitlist/route.ts`

**DEĞİŞİKLİK ÖNCESİ:**
```typescript
// Dosyaya yaz
await fs.appendFile(WAITLIST_FILE, JSON.stringify(entry) + "\n", "utf8");
```

**DEĞİŞİKLİK SONRASI:**
```typescript
import { supabase } from '@/lib/supabase'

// Supabase'e insert et
const { data, error } = await supabase
  .from('waitlist')
  .insert({
    email: emailNorm,
    mode,
    ip,
    user_agent: userAgent,
  })
  .select()
  .single()

if (error) {
  // Duplicate check (unique constraint violation)
  if (error.code === '23505') {
    return NextResponse.json(
      { ok: true, duplicate: true },
      { status: 200 }
    )
  }
  throw error
}

return NextResponse.json({ ok: true }, { status: 200 })
```

**AVANTAJLAR:**
- ✅ Duplicate kontrolü DB constraint ile (JSONL okuma yok)
- ✅ Performans: O(1) insert (dosya okuma yok)
- ✅ Kalıcılık: Vercel deploy'da data korunur

### 3.4. Admin Panel Güncelle
**Dosya:** `app/admin/waitlist/page.tsx`

**DEĞİŞİKLİK ÖNCESİ:**
```typescript
// JSONL dosyasını oku
const fileContent = await fs.readFile(WAITLIST_FILE, "utf8");
```

**DEĞİŞİKLİK SONRASI:**
```typescript
import { supabaseAdmin } from '@/lib/supabase'

// Supabase'den oku
const { data: entries, error } = await supabaseAdmin
  .from('waitlist')
  .select('*')
  .order('created_at', { ascending: false })

if (error) throw error
```

**AVANTAJLAR:**
- ✅ Filtering: SQL ile hızlı (mode, search)
- ✅ Pagination: offset/limit ile kolay
- ✅ Sorting: SQL ile optimize

---

## Adım 4: CSV Export Güncelle
**Dosya:** `app/api/admin/waitlist/csv/route.ts`

**DEĞİŞİKLİK:**
```typescript
import { supabaseAdmin } from '@/lib/supabase'

const { data: entries, error } = await supabaseAdmin
  .from('waitlist')
  .select('*')
  .order('created_at', { ascending: false })

if (error) throw error

// CSV formatına çevir (aynı mantık)
const csv = [
  "Email,Mode,Timestamp,IP,UserAgent",
  ...entries.map(e =>
    `"${e.email}","${e.mode}","${e.created_at}","${e.ip || ""}","${e.user_agent || ""}"`
  ),
].join("\n")
```

---

## Adım 5: Testing

### 5.1. Local Test (Supabase credentials ile)
```powershell
# .env.local'e Supabase credentials ekle
npm run dev

# Test
curl.exe -X POST http://localhost:3000/api/waitlist `
  -H "Content-Type: application/json" `
  -d '{"email":"test@tanis.to","mode":"dating"}'

# Supabase Dashboard'da kontrol et: Table Editor → waitlist
```

### 5.2. Vercel Deploy Test
```bash
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY
vercel env add SUPABASE_SERVICE_ROLE_KEY

vercel --prod
```

---

## Adım 6: Cutover Plan

### 6.1. Mevcut JSONL Verilerini Export Et
```powershell
# CSV export et
curl.exe -s -u admin:demo123 http://localhost:3000/api/admin/waitlist/csv > waitlist-backup.csv
```

### 6.2. Supabase'e Import Et
```
1. Supabase Dashboard → Table Editor → waitlist
2. Import → Upload CSV (waitlist-backup.csv)
3. Map columns: email → email, mode → mode, ...
4. Import
```

### 6.3. Code Deploy
```bash
git checkout -b feature/supabase-migration
# Yukarıdaki değişiklikleri yap
git add .
git commit -m "Migrate waitlist from JSONL to Supabase"
git push origin feature/supabase-migration

# Vercel'de preview deploy test et
# Başarılı olursa main'e merge
```

### 6.4. Rollback Plan
```
1. Git revert commit
2. Vercel env'den Supabase keys'leri sil
3. Eski JSONL kodu deploy et
```

---

## Adım 7: Monitoring

### 7.1. Supabase Dashboard
- Table Editor → waitlist → Row count
- Database → Connection pooling → Active connections
- Logs → Check errors

### 7.2. Vercel Logs
```bash
vercel logs --follow
```

---

## Timeline

| Adım | Tahmini Süre |
|------|--------------|
| Supabase setup | 10 dk |
| Schema oluştur | 5 dk |
| Next.js code güncelle | 30 dk |
| Local test | 10 dk |
| CSV export + import | 5 dk |
| Vercel deploy + test | 10 dk |
| **Toplam** | **~1 saat** |

---

## Checklist

- [ ] Supabase projesi oluşturuldu
- [ ] Database schema oluşturuldu (waitlist tablosu)
- [ ] RLS policies eklendi
- [ ] `@supabase/supabase-js` kuruldu
- [ ] `lib/supabase.ts` oluşturuldu
- [ ] `.env.local` Supabase credentials eklendi
- [ ] `app/api/waitlist/route.ts` güncellendi
- [ ] `app/admin/waitlist/page.tsx` güncellendi
- [ ] `app/api/admin/waitlist/csv/route.ts` güncellendi
- [ ] Local test başarılı
- [ ] Mevcut JSONL verileri CSV export edildi
- [ ] Supabase'e import edildi
- [ ] Vercel env variables eklendi
- [ ] Vercel deploy başarılı
- [ ] Smoke test başarılı

---

## Production Uyarılar

⚠️ **JSONL dosyalarını silme!**
Migration sonrası `data/waitlist.jsonl` backup olarak sakla (local'de, S3'te vb.)

⚠️ **Service Role Key güvenliği:**
`SUPABASE_SERVICE_ROLE_KEY` sadece server-side route'larda kullan, client'a asla expose etme!

⚠️ **Rate Limiting:**
Supabase Free tier: 500 MB storage, 2GB egress/month.
Upgrade gerekirse Pro plan ($25/month).

---

**Sıradaki:** Email servisi entegrasyonu (bkz. `email-integration-plan.md`)
