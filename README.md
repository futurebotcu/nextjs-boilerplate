# Tanış — Waitlist Website

**Pre-launch website and waitlist for "Tanış", a selective-matching concept focused on real-life meetings.**
**Gerçek buluşmaya odaklanan seçici eşleşme konsepti "Tanış" için lansman öncesi web sitesi ve bekleme listesi.**

> Repository name is kept as `nextjs-boilerplate`; the project itself is Tanış. / Depo adı `nextjs-boilerplate` olarak korunmuştur; proje Tanış'tır.

---

## Project Overview / Proje Hakkında

**EN** — A Next.js website that explains the Tanış idea — fewer endless chats, more planned real meetings with verified profiles — and collects waitlist sign-ups. It includes a protected admin area to review sign-ups and export them as CSV.

**TR** — Tanış fikrini (sonsuz mesajlaşma yerine doğrulanmış profillerle planlanan gerçek buluşmalar) anlatan ve bekleme listesi kaydı toplayan bir Next.js web sitesi. Kayıtları incelemek ve CSV olarak dışa aktarmak için korumalı bir yönetim alanı içerir.

## Problem & Purpose / Problem ve Amaç

**EN** — Before building a full app, the concept needed a way to test demand and collect early users. The site provides a low-cost validation step: a clear message, a sign-up form and basic admin reporting.

**TR** — Tam bir uygulama geliştirmeden önce konseptin talebini ölçmek ve ilk kullanıcıları toplamak gerekiyordu. Site, düşük maliyetli bir doğrulama adımı sunar: net bir mesaj, kayıt formu ve temel yönetim raporu.

## Key Features / Temel Özellikler

| EN | TR |
|---|---|
| Landing page and verification explainer page | Ana sayfa ve doğrulama açıklama sayfası |
| Waitlist API with input validation, body-size limit and IP-based rate limiting | Girdi doğrulama, istek boyutu sınırı ve IP bazlı hız sınırlı bekleme listesi API'si |
| SQLite storage (`better-sqlite3`), path configurable via `WAITLIST_DB_PATH` | SQLite depolama (`better-sqlite3`), yol `WAITLIST_DB_PATH` ile ayarlanabilir |
| Admin area behind HTTP Basic Auth (timing-safe compare), summary stats and CSV export | HTTP Basic Auth (zamanlamaya dayanıklı karşılaştırma) arkasında yönetim alanı, özet istatistikler ve CSV dışa aktarma |
| Admin is disabled entirely when credentials are not configured | Kimlik bilgileri tanımlı değilse yönetim alanı tamamen kapalıdır |
| Health endpoint and privacy page | Sağlık kontrolü uç noktası ve gizlilik sayfası |

## Technology Stack / Teknoloji Altyapısı

Next.js 15 (App Router) · React 19 · TypeScript · better-sqlite3 · GitHub Actions

## Architecture / Mimari

```
app/                      # pages: /, /verify, /privacy, /admin/waitlist
app/api/waitlist          # POST sign-up (validation + rate limit)
app/api/admin/waitlist    # CSV export (Basic Auth via middleware.ts)
app/api/health            # health check
lib/db.ts                 # SQLite singleton
scripts/                  # waitlist migration, normalisation and smoke test
docs/                     # deployment guide, plans for e-mail and verification
```

## Testing / Testler

**EN** — CI installs dependencies, builds the app and runs `scripts/smoke-waitlist.mjs` against the running server. There is no unit-test suite.

**TR** — CI bağımlılıkları kurar, uygulamayı derler ve çalışan sunucuya karşı `scripts/smoke-waitlist.mjs` duman testini çalıştırır. Birim test paketi yoktur.

## Current Status / Mevcut Durum

**EN** — Waitlist MVP. E-mail sending and profile verification are documented as plans in `docs/` and are **not implemented**. The matching app itself is not part of this repository.

**TR** — Bekleme listesi MVP'si. E-posta gönderimi ve profil doğrulama `docs/` altında plan olarak belgelenmiştir ve **henüz uygulanmamıştır**. Eşleşme uygulamasının kendisi bu depoda değildir.

## Installation / Kurulum

```bash
npm install
cp .env.local.example .env.local   # set ADMIN_USER and a strong ADMIN_PASS
npm run dev                        # http://localhost:3000
```

## Development Approach / Geliştirme Yaklaşımı

Built by Fatih Kartal with AI-assisted engineering workflows. / Fatih Kartal tarafından yapay zekâ destekli geliştirme süreçleriyle geliştirildi.

## License / Lisans

No open-source license is granted; all rights reserved. / Açık kaynak lisansı verilmemiştir; tüm hakları saklıdır.
