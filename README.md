# Tanış

**Selective matching focused on short video calls and real-life meetings — waitlist website plus an in-development app backend.**
**Kısa görüntülü görüşme ve gerçek buluşmaya odaklanan seçici eşleşme — bekleme listesi sitesi ve geliştirme aşamasındaki uygulama altyapısı.**

> Repository name is kept as `nextjs-boilerplate`; the project is Tanış. / Depo adı `nextjs-boilerplate` olarak korunmuştur; proje Tanış'tır.

🇬🇧 [English](#english) · 🇹🇷 [Türkçe](#türkçe)

---

## English

### Project Overview

Tanış is a matching concept with two modes — **dating** and **BFF** (friendship) — built around one idea: fewer endless chats, more planned meetings. After a mutual match, people have a short video call, give a verdict, and can then schedule and check in to a real meeting.

This repository contains two parts at different maturity levels:

1. **Waitlist website (working):** landing, "how it works", vision, verification explainer and privacy pages; a waitlist API; and a protected admin area with CSV export.
2. **App backend and screens (in development):** a REST API (`/api/v1`) for accounts, discovery, matches, messaging, video and vouching; a Socket.io server for video-call signalling; and early screens for sign-up, login, dashboard, call, meetup and verdict.

### Problem & Purpose

Mainstream dating apps optimise for swiping and messaging, so many matches never meet. Tanış tests a stricter flow: verified, balanced communities, a short call before anything else, and accountability for no-shows. The waitlist validates demand; the backend explores whether the flow can be built end-to-end.

### Key Features and Current Status

| Area | What exists in the code | Status |
|---|---|---|
| Waitlist | `POST /api/waitlist` with validation, 5 KB body limit, IP-based rate limiting; SQLite storage; admin page with Basic Auth (timing-safe compare) and CSV export | ✅ Working (CI smoke test) |
| Authentication | Register, login, logout and refresh (`/api/v1/auth/*`); bcrypt password hashing; JWT access tokens plus refresh tokens stored in SQLite; React auth context | 🟡 Implemented; no automated tests |
| Gender-balanced onboarding | New users are activated or placed on a waitlist depending on the gender ratio per mode; admin endpoints to view the ratio, process the queue and activate users | 🟡 Implemented; no automated tests |
| Discovery | Candidate feed and like/pass swipes with a daily like limit (`/api/v1/discovery`) | 🟡 API only — no discovery screen yet |
| Matches | Match list and detail, meetup scheduling, location check-in with distance calculation, post-call verdicts; cron endpoints that expire stale matches and missed meetup deadlines | 🟡 API + meetup and verdict screens; cron auth relies on an optional `CRON_SECRET` |
| Messaging | Conversations and messages over REST (`/api/v1/conversations`); in-call text chat over Socket.io | 🟡 API only — no inbox screen, no real-time push for conversations |
| Video calls | Socket.io server (`server.ts`, `npm run start:socket`) for WebRTC signalling, call rooms, 3–5 minute duration limits, ice-breaker questions and a verdict prompt when the call ends; call screen | 🟡 Implemented; not tested end-to-end |
| Video uploads | S3 presigned upload URLs, confirmation and status endpoints | 🟠 Partial — transcoding/processing is **simulated** |
| Profile photo | Upload endpoint | 🟠 Placeholder — returns a mock upload structure, no real storage |
| Vouching | Members can vouch for each other, with per-user limits and penalties (`/api/v1/vouch`) | 🟡 API only |
| Posts | Create, list, delete and like posts (`/api/v1/posts`) | 🟡 API only |
| "Elite Score" | Profile score from weighted categories (visual 40%, intellectual 30%, vibe/activity 30%) plus a vouch bonus; tiers and entry thresholds | 🟡 **Rule-based heuristic**, not machine learning; photo quality is not actually analysed |
| Ice-breakers | Question generator from templates and keyword matching on bios | 🟡 Rule-based |
| E-mail and identity verification | Plans in `docs/` and an explainer page | ⛔ Not implemented |

An OpenAPI description of the v1 API is in [`docs/api/openapi.yaml`](docs/api/openapi.yaml).

### Technology Stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · SQLite (`better-sqlite3`) · bcrypt · JSON Web Tokens · Socket.io (WebRTC signalling) · AWS S3 SDK (presigned URLs) · GitHub Actions

### Architecture

```
app/                         pages: /, /nasil-calisir, /vizyon, /verify, /gizlilik,
                             /(auth)/register|login|dashboard|waitlist, /call|meetup|verdict/[matchId],
                             /admin/waitlist
app/api/waitlist             public waitlist sign-up
app/api/admin/waitlist/csv   CSV export (Basic Auth in middleware.ts)
app/api/v1/*                 auth, user, discovery, matches, conversations, posts, video, vouch, admin
app/api/cron/*               match and meetup-deadline expiry
lib/db.ts                    SQLite schema (20 tables) and data access
lib/auth.ts                  password hashing, JWT and refresh tokens
lib/socket/                  Socket.io server, client and video-call hook
lib/ai-scoring.ts            rule-based profile score
lib/gender-balance.ts        activation / waitlist logic
lib/video-upload.ts          S3 presigned uploads
server.ts                    custom Node server that hosts Next.js + Socket.io
```

### Testing

- **CI (GitHub Actions):** `npm ci` → `npm run build` → start the server on port **3001** → wait for `/api/health` → run `scripts/smoke-waitlist.mjs` (sign-up, duplicate detection, admin auth, CSV export).
- **Coverage:** the smoke test covers only the waitlist. The v1 API, Socket.io server and app screens have **no automated tests** yet.

### Current Status

Waitlist website: working MVP. App backend: in development — most API endpoints are implemented, but several features are API-only, partially simulated or placeholders (see the table above). Not production-ready: secrets such as `JWT_SECRET` and `CRON_SECRET` must be configured, and the code has a development fallback for `JWT_SECRET` that must not be used in production.

### Installation

```bash
npm install
cp .env.example .env.local      # set ADMIN_USER, ADMIN_PASS, JWT_SECRET, AWS/S3 values as needed
npm run dev                     # Next.js only, http://localhost:3001
npm run dev:socket              # Next.js + Socket.io custom server (video calls)
npm run build && npm run start  # production build on port 3001
```

The database location can be changed with `WAITLIST_DB_PATH` (default `data/waitlist.db`).

### Development Approach

Built by Fatih Kartal with AI-assisted engineering workflows (AI coding assistants for planning, implementation and review).

### License

No open-source license is granted; all rights reserved.

---

## Türkçe

### Proje Hakkında

Tanış, **dating** ve **BFF** (arkadaşlık) olmak üzere iki modu olan bir eşleşme konseptidir. Temel fikir şu: sonsuz mesajlaşma yerine planlanmış buluşmalar. Karşılıklı eşleşmeden sonra kişiler kısa bir görüntülü görüşme yapar, karar verir, ardından gerçek bir buluşma planlayıp buluşma yerinde check-in yapabilir.

Bu depoda olgunluk seviyesi farklı iki bölüm var:

1. **Bekleme listesi sitesi (çalışıyor):** Ana sayfa, "nasıl çalışır", vizyon, doğrulama açıklaması ve gizlilik sayfaları; bekleme listesi API'si; CSV dışa aktarmalı korumalı yönetim alanı.
2. **Uygulama altyapısı ve ekranları (geliştirme aşamasında):** Hesap, keşif, eşleşme, mesajlaşma, video ve vouch için REST API (`/api/v1`); görüntülü görüşme sinyalleşmesi için Socket.io sunucusu; kayıt, giriş, panel, görüşme, buluşma ve karar için ilk ekranlar.

### Problem ve Amaç

Yaygın tanışma uygulamaları kaydırma ve mesajlaşmaya odaklanır; bu yüzden eşleşmelerin çoğu hiç buluşmaya dönüşmez. Tanış daha sıkı bir akışı dener: doğrulanmış ve dengeli topluluklar, her şeyden önce kısa bir görüşme ve buluşmaya gelmeyenler için sorumluluk. Bekleme listesi talebi ölçer; altyapı ise bu akışın uçtan uca kurulup kurulamayacağını araştırır.

### Temel Özellikler ve Mevcut Durum

| Alan | Kodda olan | Durum |
|---|---|---|
| Bekleme listesi | Doğrulamalı `POST /api/waitlist`, 5 KB istek sınırı, IP bazlı hız sınırı; SQLite; Basic Auth (zamanlamaya dayanıklı karşılaştırma) ile yönetim sayfası ve CSV dışa aktarma | ✅ Çalışıyor (CI duman testi) |
| Kimlik doğrulama | Kayıt, giriş, çıkış ve token yenileme (`/api/v1/auth/*`); bcrypt; JWT erişim token'ı ve SQLite'ta saklanan yenileme token'ları; React auth context | 🟡 Uygulandı; otomatik test yok |
| Cinsiyet dengeli katılım | Yeni kullanıcı, moda göre cinsiyet oranına bakılarak hemen aktifleşir ya da bekleme listesine alınır; oranı görme, kuyruğu işleme ve kullanıcı aktifleştirme için yönetim uç noktaları | 🟡 Uygulandı; otomatik test yok |
| Keşif | Aday akışı ve günlük beğeni sınırlı beğen/geç (`/api/v1/discovery`) | 🟡 Yalnızca API — keşif ekranı yok |
| Eşleşmeler | Eşleşme listesi ve detayı, buluşma planlama, mesafe hesaplamalı konum check-in'i, görüşme sonrası karar; süresi geçen eşleşme ve buluşmaları kapatan cron uç noktaları | 🟡 API + buluşma ve karar ekranları; cron yetkisi isteğe bağlı `CRON_SECRET`'a bağlı |
| Mesajlaşma | REST üzerinden sohbetler ve mesajlar (`/api/v1/conversations`); görüşme içinde Socket.io ile yazılı sohbet | 🟡 Yalnızca API — gelen kutusu ekranı ve sohbetler için anlık bildirim yok |
| Görüntülü görüşme | WebRTC sinyalleşmesi, görüşme odaları, 3–5 dakika süre sınırı, buz kırıcı sorular ve görüşme bitince karar istemi yapan Socket.io sunucusu (`server.ts`, `npm run start:socket`); görüşme ekranı | 🟡 Uygulandı; uçtan uca test edilmedi |
| Video yükleme | S3 presigned yükleme adresi, onay ve durum uç noktaları | 🟠 Kısmi — video işleme **simüle ediliyor** |
| Profil fotoğrafı | Yükleme uç noktası | 🟠 Yer tutucu — sahte bir yükleme yapısı döner, gerçek depolama yok |
| Vouch (kefalet) | Üyeler birbirine kefil olabilir; kişi başı sınır ve cezalar (`/api/v1/vouch`) | 🟡 Yalnızca API |
| Gönderiler | Gönderi oluşturma, listeleme, silme ve beğenme (`/api/v1/posts`) | 🟡 Yalnızca API |
| "Elite Skor" | Ağırlıklı kategorilerden (görsel, entelektüel, aktivite, vouch) profil puanı; seviyeler ve giriş eşikleri | 🟡 **Kural tabanlı sezgisel hesaplama**, makine öğrenmesi değil; fotoğraf kalitesi gerçekte analiz edilmiyor |
| Buz kırıcı sorular | Şablonlardan ve biyografi anahtar kelimelerinden soru üretimi | 🟡 Kural tabanlı |
| E-posta ve kimlik doğrulama | `docs/` altında planlar ve bir açıklama sayfası | ⛔ Uygulanmadı |

v1 API'nin OpenAPI tanımı: [`docs/api/openapi.yaml`](docs/api/openapi.yaml).

### Teknoloji Altyapısı

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · SQLite (`better-sqlite3`) · bcrypt · JSON Web Token · Socket.io (WebRTC sinyalleşmesi) · AWS S3 SDK (presigned URL) · GitHub Actions

### Mimari

Klasör yapısı yukarıdaki İngilizce "Architecture" bölümündedir. Özetle: `app/` sayfaları ve API rotalarını, `lib/` veritabanı, kimlik doğrulama, Socket.io, puanlama, cinsiyet dengesi ve video yükleme mantığını, `server.ts` ise Next.js ile Socket.io'yu birlikte çalıştıran özel Node sunucusunu içerir. SQLite şemasında 20 tablo vardır.

### Testler

- **CI (GitHub Actions):** `npm ci` → `npm run build` → sunucuyu **3001** portunda başlatma → `/api/health` hazır olana kadar bekleme → `scripts/smoke-waitlist.mjs` (kayıt, mükerrer kayıt kontrolü, yönetim yetkisi, CSV dışa aktarma).
- **Kapsam:** Duman testi yalnızca bekleme listesini kapsar. v1 API, Socket.io sunucusu ve uygulama ekranları için henüz **otomatik test yok**.

### Mevcut Durum

Bekleme listesi sitesi çalışan bir MVP'dir. Uygulama altyapısı geliştirme aşamasındadır: API uç noktalarının çoğu yazıldı, ancak bazı özellikler yalnızca API olarak var, kısmen simüle ediliyor ya da yer tutucu (bkz. tablo). Production için hazır değildir: `JWT_SECRET` ve `CRON_SECRET` gibi gizli değerler tanımlanmalıdır. Kodda `JWT_SECRET` için geliştirme amaçlı bir varsayılan değer vardır ve production'da kullanılmamalıdır.

### Kurulum

```bash
npm install
cp .env.example .env.local      # ADMIN_USER, ADMIN_PASS, JWT_SECRET ve gerekirse AWS/S3 değerleri
npm run dev                     # yalnızca Next.js, http://localhost:3001
npm run dev:socket              # Next.js + Socket.io özel sunucusu (görüntülü görüşme)
npm run build && npm run start  # 3001 portunda production derlemesi
```

Veritabanı konumu `WAITLIST_DB_PATH` ile değiştirilebilir (varsayılan `data/waitlist.db`).

### Geliştirme Yaklaşımı

Fatih Kartal tarafından yapay zekâ destekli geliştirme süreçleriyle (planlama, kodlama ve incelemede yapay zekâ kodlama asistanları) geliştirildi.

### Lisans

Açık kaynak lisansı verilmemiştir; tüm hakları saklıdır.
