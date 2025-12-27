# Tanış Kimlik Doğrulama Planı

## Genel Bakış

Tanış'ta kalite ve güven odaklıyız. Doğrulama sistemi, sahte profilleri engeller ve kullanıcı güvenliğini garanti eder.

---

## Doğrulama Seçenekleri

### A) Selfie Video + Liveness Detection (3rd Party)

**Önerilen Servisler:**
- **Onfido**: Liveness + ID verification
- **Sumsub**: Video KYC + face matching
- **Veriff**: Real-time video verification

**Avantajlar:**
- ✅ Otomatik, hızlı (1-2 dakika)
- ✅ Liveness detection (deep fake engelleme)
- ✅ Profil fotoğrafı ile karşılaştırma

**Dezavantajlar:**
- ❌ Maliyetli ($0.5-2 per verification)
- ❌ 3rd party'ye veri paylaşımı
- ❌ Entegrasyon karmaşıklığı

---

### B) Selfie + ID Check (KVKK Hassas)

**Nasıl Çalışır:**
- Kullanıcı kimlik kartı/pasaport fotoğrafı yükler
- Yüz tanıma ile profil fotoğrafı eşleştirilir
- Manuel veya otomatik onay

**Avantajlar:**
- ✅ Yüksek güvenlik
- ✅ Resmi kimlik doğrulaması

**Dezavantajlar:**
- ❌ KVKK uyumu zor (kimlik numarası hassas veri)
- ❌ Kullanıcı deneyimi kötü (kimlik yüklemek istemeyebilirler)
- ❌ Saklama ve güvenlik yükümlülükleri ağır

---

### C) **MVP Önerisi: Selfie Video + Manuel Review** ⭐

**Nasıl Çalışır:**
1. Kullanıcı 5-10 saniyelik selfie video kaydeder (browser üzerinden)
2. Video, profil fotoğrafları ile birlikte admin panele düşer
3. Ekip manuel olarak onaylar (aynı kişi mi?)
4. Onay sonrası kullanıcı "doğrulanmış" badge alır

**Avantajlar:**
- ✅ Basit, hızlı entegrasyon
- ✅ Maliyet yok (ilk beta için yeterli)
- ✅ KVKK uyumu kolay (sadece selfie video, kimlik yok)
- ✅ Kullanıcı dostu

**Dezavantajlar:**
- ❌ Manuel iş yükü (scale olmaz)
- ❌ Liveness detection yok (deep fake riski düşük ama var)

**MVP için ideal:** İlk 500-1000 kullanıcı için manuel review yeterli. Sonra 3rd party'ye geçiş.

---

## Teknik Mimari (MVP)

### Frontend (Browser Video Kaydı)

```typescript
// app/verify/upload/page.tsx
import { useRef, useState } from "react";

export default function VerifyUpload() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [recording, setRecording] = useState(false);

  async function startRecording() {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    videoRef.current!.srcObject = stream;
    // MediaRecorder ile kayıt başlat
  }

  async function uploadVideo(blob: Blob) {
    const formData = new FormData();
    formData.append("video", blob);
    await fetch("/api/verify/upload", { method: "POST", body: formData });
  }

  return <div>{/* UI */}</div>;
}
```

### Backend (Video Storage)

**Seçenekler:**
1. **Vercel Blob Storage** (önerilen): Max 500MB/file, CDN entegre
2. **Supabase Storage**: Free tier 1GB, public/private bucket
3. **AWS S3**: Maliyet etkin, güvenli

**Video Formatı:**
- WebM (browser native)
- Max boyut: 10MB
- Max süre: 15 saniye

### Admin Panel Entegrasyonu

```typescript
// app/admin/verify/page.tsx
// Bekleyen doğrulamaları listele
// Video + profil fotoğraflarını yan yana göster
// Onay/Red butonları
```

---

## Güvenlik ve Privacy

### Video Saklama
- ✅ **HTTPS zorunlu** (tüm transfer şifreli)
- ✅ **Private bucket** (sadece admin erişimi)
- ✅ **Retention policy**: Onay sonrası 30 gün sakla, sonra sil
- ✅ **Encryption at rest** (S3/Vercel Blob default)

### KVKK Uyumu
- Selfie video **biyometrik veri sayılmaz** (kimlik numarası yok)
- Kullanıcıdan açık rıza alınmalı (checkbox: "Doğrulama için selfie video kaydını onaylıyorum")
- Silme hakkı: kullanıcı istediğinde video silinmeli

### Liveness Detection (Gelecek)
- Basit yöntem: "Başını sağa çevir, gülümse" gibi komutlar
- Gelişmiş: 3rd party AI (Onfido, Sumsub)

---

## Implementasyon Adımları

### Phase 1: MVP (Beta)
1. Browser video kaydı UI (`/verify/upload`)
2. Video upload endpoint (`/api/verify/upload`)
3. Vercel Blob storage entegrasyonu
4. Admin panel (`/admin/verify`) - manuel review
5. Kullanıcıya "doğrulanmış" badge ekleme

**Süre:** 1-2 hafta

### Phase 2: Otomatikleşme (Scale)
1. Yüz tanıma API entegrasyonu (face matching)
2. Basic liveness detection (komut bazlı)
3. Otomatik red/onay sistemi
4. Hatalı durumlar için manuel review

**Süre:** 2-3 hafta

### Phase 3: Production (Full)
1. 3rd party liveness (Onfido/Sumsub)
2. Real-time verification (2 dakika içinde)
3. Fraud detection (tekrar kayıt engelleme)

**Süre:** 4+ hafta

---

## Maliyet Tahmini

### MVP (Manual Review)
- **Hosting:** Vercel Blob (5GB free) → $0
- **İşçilik:** Manuel review (10 sn/kişi) → internal
- **Toplam:** ~$0/month (ilk 500 kullanıcı)

### Scale (Automated)
- **3rd Party API:** $0.5-2 per verification
- **500 kullanıcı/ay:** $250-1000/month
- **Storage:** ~$10/month (video retention)

---

## Öneriler

1. **MVP ile başla:** Manuel review, beta için yeterli
2. **Kullanıcı deneyimi:** Video kaydı 15 saniyeyi geçmemeli
3. **Privacy first:** Video retention 30 gün, sonra otomatik sil
4. **3rd party hazırlık:** Onfido/Sumsub entegrasyonu için API key al (gelecek için)

---

## Sonuç

**Tanış Beta 1 için önerilen yaklaşım:**
- ✅ Selfie video + manuel review
- ✅ Basit, hızlı, KVKK uyumlu
- ✅ Maliyet sıfır (scale'e kadar)

**Beta 2+ için:**
- ✅ 3rd party liveness (Onfido)
- ✅ Otomatik onay (2 dakika içinde)
