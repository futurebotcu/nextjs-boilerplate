# Tanış Email Integration: Waitlist Onay Maili (MVP)

## Hedef

Kullanıcı waitlist'e kaydolunca **otomatik onay maili** göndermek.

---

## Email Servisi Seçimi: Resend (Önerilen)

**Neden Resend?**
- ✅ Modern, kolay API (React Email ile entegre)
- ✅ Free tier: 3,000 email/month (MVP için yeterli)
- ✅ Türkiye'ye gönderim sorun yok
- ✅ Domain doğrulama basit

**Alternatifler:**
- SendGrid: Daha eski, karmaşık API
- AWS SES: Ucuz ama setup karmaşık
- Mailgun: İyi ama Resend kadar modern değil

---

## Adım 1: Resend Kurulum

### 1.1. Resend Hesabı Oluştur
```
1. https://resend.com → Sign up
2. Verify email
3. Add domain: tanis.to
   - DNS records ekle (TXT, CNAME, MX)
   - Verify domain (24 saat içinde)
```

### 1.2. API Key Al
```
1. Resend Dashboard → API Keys
2. Create API Key
3. Name: "Tanış Production"
4. Copy key: re_xxxxxxxxxxxxx
```

### 1.3. Environment Variable
**.env.local:**
```bash
RESEND_API_KEY=re_xxxxxxxxxxxxx
```

---

## Adım 2: Next.js Kurulum

### 2.1. Resend + React Email Kur
```powershell
npm install resend react-email @react-email/components
```

### 2.2. Resend Client Oluştur
**Dosya:** `lib/resend.ts` (yeni)
```typescript
import { Resend } from 'resend'

if (!process.env.RESEND_API_KEY) {
  throw new Error('RESEND_API_KEY is not set')
}

export const resend = new Resend(process.env.RESEND_API_KEY)
```

---

## Adım 3: Email Template (React Email)

### 3.1. Email Template Oluştur
**Dosya:** `emails/waitlist-confirmation.tsx` (yeni klasör)
```typescript
import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Text,
} from '@react-email/components'

interface WaitlistConfirmationEmailProps {
  email: string
  mode: 'dating' | 'bff' | 'social'
}

export const WaitlistConfirmationEmail = ({
  email,
  mode,
}: WaitlistConfirmationEmailProps) => {
  const modeLabels = {
    dating: 'Dating',
    bff: 'BFF (Arkadaşlık)',
    social: 'Sosyal',
  }

  return (
    <Html>
      <Head />
      <Preview>Tanış bekleme listesine hoş geldin!</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>Hoş geldin! 🎉</Heading>
          <Text style={text}>
            Merhaba,
          </Text>
          <Text style={text}>
            Tanış bekleme listesine başarıyla katıldın!
            <strong> {modeLabels[mode]}</strong> modu için sıradaki kişi sensin.
          </Text>
          <Text style={text}>
            <strong>E-posta:</strong> {email}
            <br />
            <strong>Mod:</strong> {modeLabels[mode]}
          </Text>
          <Text style={text}>
            Tanış beta açılışı yaklaşınca sana haber vereceğiz.
            O zamana kadar sosyal medya hesaplarımızı takip edebilirsin:
          </Text>
          <Text style={text}>
            <Link href="https://twitter.com/tanisapp" style={link}>
              Twitter
            </Link>
            {' • '}
            <Link href="https://instagram.com/tanisapp" style={link}>
              Instagram
            </Link>
          </Text>
          <Text style={text}>
            Sorularını{' '}
            <Link href="mailto:hi@tanis.to" style={link}>
              hi@tanis.to
            </Link>
            {' '}adresine gönderebilirsin.
          </Text>
          <Text style={footer}>
            © {new Date().getFullYear()} Tanış
            <br />
            <Link href="https://tanis.to/privacy" style={footerLink}>
              Gizlilik Politikası
            </Link>
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

export default WaitlistConfirmationEmail

const main = {
  backgroundColor: '#f6f9fc',
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
}

const container = {
  backgroundColor: '#ffffff',
  margin: '0 auto',
  padding: '40px 20px',
  maxWidth: '560px',
}

const h1 = {
  color: '#18181b',
  fontSize: '24px',
  fontWeight: '600',
  lineHeight: '32px',
  margin: '0 0 20px',
}

const text = {
  color: '#3f3f46',
  fontSize: '16px',
  lineHeight: '24px',
  margin: '0 0 16px',
}

const link = {
  color: '#2563eb',
  textDecoration: 'underline',
}

const footer = {
  color: '#71717a',
  fontSize: '12px',
  lineHeight: '18px',
  marginTop: '32px',
  borderTop: '1px solid #e4e4e7',
  paddingTop: '16px',
}

const footerLink = {
  color: '#71717a',
  textDecoration: 'underline',
}
```

---

## Adım 4: Waitlist API'ye Email Gönderimi Ekle

### 4.1. Route Güncelle
**Dosya:** `app/api/waitlist/route.ts`

**EKLE (duplicate check'ten sonra):**
```typescript
import { resend } from '@/lib/resend'
import WaitlistConfirmationEmail from '@/emails/waitlist-confirmation'

// ... existing validation code ...

// Duplicate ise email gönderme
if (isDuplicate) {
  return NextResponse.json(
    { ok: true, duplicate: true },
    { status: 200 }
  )
}

// Yeni kayıt → email gönder
try {
  await resend.emails.send({
    from: 'Tanış <noreply@tanis.to>',
    to: emailNorm,
    subject: 'Tanış bekleme listesine hoş geldin!',
    react: WaitlistConfirmationEmail({ email: emailNorm, mode }),
  })
} catch (emailError) {
  console.error('Email gönderme hatası:', emailError)
  // Email hatası entry'yi engellemez (silent fail)
  // Production'da error tracking servisi kullan (Sentry vb.)
}

// DB'ye yaz (veya JSONL)
// ... existing code ...

return NextResponse.json({ ok: true }, { status: 200 })
```

**NOT:** Email gönderimi **async** ama entry yazımını engellememeli (silent fail).

---

## Adım 5: Local Test

### 5.1. Resend Test Mode (Dev)
Resend development mode'da gerçek email göndermez, sadece log'lar.

**Test:**
```powershell
npm run dev

curl.exe -X POST http://localhost:3000/api/waitlist `
  -H "Content-Type: application/json" `
  -d '{"email":"test@tanis.to","mode":"dating"}'
```

**Kontrol:**
- Terminal'de "Email sent" log'u görmeli
- Resend Dashboard → Logs → Email görünmeli

### 5.2. React Email Preview (Optional)
```powershell
npx react-email dev
# http://localhost:3000 → Email preview
```

---

## Adım 6: Production Deploy

### 6.1. Vercel Env Variables
```bash
vercel env add RESEND_API_KEY
# Paste: re_xxxxxxxxxxxxx
```

### 6.2. Domain Verify
```
1. Resend Dashboard → Domains → tanis.to
2. DNS records ekle:
   - TXT: _resend.tanis.to → "v=DKIM1; ..."
   - CNAME: resend._domainkey.tanis.to → ...
   - MX: tanis.to → feedback-smtp.resend.com
3. Verify (24 saat içinde)
```

### 6.3. Deploy + Test
```bash
git add .
git commit -m "Add email confirmation for waitlist"
git push origin main

# Vercel deploy sonrası
curl.exe -X POST https://tanis.to/api/waitlist `
  -H "Content-Type: application/json" `
  -d '{"email":"your-real-email@gmail.com","mode":"dating"}'

# Email inbox'unuzu kontrol edin
```

---

## Adım 7: Email Tracking (Optional)

### 7.1. Resend Webhooks
```typescript
// app/api/webhooks/resend/route.ts (yeni)
import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const event = await req.json()

  // Event types:
  // - email.sent
  // - email.delivered
  // - email.bounced
  // - email.complained

  console.log('Resend webhook:', event)

  // Supabase'e log et (optional)
  // await supabase.from('email_logs').insert({
  //   email_id: event.data.email_id,
  //   event_type: event.type,
  //   created_at: event.created_at,
  // })

  return NextResponse.json({ received: true })
}
```

### 7.2. Webhook URL Ekle
```
Resend Dashboard → Webhooks → Add endpoint
URL: https://tanis.to/api/webhooks/resend
Events: email.sent, email.delivered, email.bounced
```

---

## Adım 8: Email Unsubscribe (Gelecek)

### 8.1. Unsubscribe Link
Email template'e ekle:
```typescript
<Text style={footer}>
  Bekleme listesinden çıkmak için{' '}
  <Link href={`https://tanis.to/unsubscribe?email=${email}`} style={footerLink}>
    buraya tıkla
  </Link>
</Text>
```

### 8.2. Unsubscribe Route
```typescript
// app/unsubscribe/page.tsx (gelecek adım)
// Kullanıcı email'ini sil veya "unsubscribed" flag ekle
```

---

## Checklist

- [ ] Resend hesabı oluşturuldu
- [ ] Domain (tanis.to) eklendi + DNS records
- [ ] Resend API key alındı
- [ ] `.env.local` → RESEND_API_KEY eklendi
- [ ] `resend` + `react-email` kuruldu
- [ ] `lib/resend.ts` oluşturuldu
- [ ] `emails/waitlist-confirmation.tsx` oluşturuldu
- [ ] `app/api/waitlist/route.ts` email gönderimi eklendi
- [ ] Local test başarılı (email log'u)
- [ ] Vercel env RESEND_API_KEY eklendi
- [ ] Production deploy + gerçek email test

---

## Production Uyarılar

⚠️ **Email gönderimi fail etse bile entry yazılmalı** (silent fail)

⚠️ **Resend Free tier limiti:** 3,000 email/month
- Aşarsa: Pro plan ($20/month, 50k emails)

⚠️ **Spam klasörü:** İlk emailler spam'e düşebilir
- Domain reputation zamanla artacak
- SPF/DKIM/DMARC records doğru olmalı

⚠️ **GDPR/KVKK:** Email consent alındı (waitlist form'da)

---

**Sıradaki:** Deployment final checklist (bkz. `deployment-checklist.md`)
