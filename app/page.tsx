"use client";
export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50">
      {/* Top bar */}
      <header className="sticky top-0 z-10 border-b border-white/10 bg-zinc-950/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-2xl bg-white/10 ring-1 ring-white/15" />
            <div className="leading-tight">
              <div className="text-base font-semibold tracking-tight">Tanış</div>
              <div className="text-xs text-zinc-300/80">Seçici eşleşme • Gerçek buluşma</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="#bekleme-listesi"
              className="rounded-full border border-white/15 px-4 py-2 text-sm text-zinc-100 hover:bg-white/5"
            >
              Bekleme Listesi
            </a>
            <a
              href="#nasil-calisir"
              className="rounded-full border border-white/15 px-4 py-2 text-sm text-zinc-100 hover:bg-white/5 hidden sm:inline-flex"
            >
              Nasıl Çalışır?
            </a>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="mx-auto max-w-6xl px-5 pb-20 pt-10 sm:pt-16">
        <div className="grid gap-10 md:grid-cols-2 md:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-zinc-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Kapalı beta • Davet / kota ile
            </div>

            <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">
              Tanış: <span className="text-zinc-200">“mesajlaşma” değil,</span>{" "}
              <span className="text-white">gerçek görüşme</span>.
            </h1>

            <p className="mt-5 text-base leading-relaxed text-zinc-300">
              Tanış, sıradan dating uygulamalarından farklı: <b>en az 3 foto</b>,{" "}
              <b>yüz görünümü</b> ve <b>doğrulama</b> olmadan mesaj yok. Eşleşme olunca
              amaç net: <b>buluşmayı planlamak</b>.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <a
                href="#bekleme-listesi"
                className="inline-flex items-center justify-center rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-zinc-950 hover:bg-zinc-200"
              >
                Bekleme listesine katıl
              </a>

              <button
                type="button"
                onClick={() => alert("Henüz giriş/kayıt sayfası eklemedik. Bir sonraki adım /auth olacak.")}
                className="inline-flex items-center justify-center rounded-2xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
              >
                Giriş / Kayıt (yakında)
              </button>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3 text-xs text-zinc-300">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <div className="text-white/90 font-semibold">3+ Foto</div>
                <div className="mt-1 text-zinc-300/90">Profil tamamlanmaz.</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <div className="text-white/90 font-semibold">Doğrulama</div>
                <div className="mt-1 text-zinc-300/90">Mesaj açılmaz.</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <div className="text-white/90 font-semibold">Buluşma</div>
                <div className="mt-1 text-zinc-300/90">Net hedef, net akış.</div>
              </div>
            </div>
          </div>

          {/* Right card */}
          <div className="rounded-3xl border border-white/10 bg-gradient-to-b from-white/10 to-white/5 p-6">
            <div className="rounded-2xl border border-white/10 bg-zinc-950/40 p-5">
              <div className="text-sm font-semibold text-white/90">Tanış’ın mantığı</div>
              <ul className="mt-4 space-y-3 text-sm text-zinc-200/90">
                <li className="flex gap-3">
                  <span className="mt-0.5 h-6 w-6 shrink-0 rounded-xl bg-white/10 ring-1 ring-white/15" />
                  <span>
                    Profil → <b>en az 3 foto</b> + yüz kontrolü.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="mt-0.5 h-6 w-6 shrink-0 rounded-xl bg-white/10 ring-1 ring-white/15" />
                  <span>
                    Eşleşme → <b>buluşma planı</b> ekranı açılır.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="mt-0.5 h-6 w-6 shrink-0 rounded-xl bg-white/10 ring-1 ring-white/15" />
                  <span>
                    Doğrulama yoksa → <b>mesaj yok</b>. Kalite & güven.
                  </span>
                </li>
              </ul>

              <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-xs text-zinc-300">
                  Not: İlk sürüm web (tanis.to). Ardından Android/iOS paketlenir.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* How it works */}
        <section id="nasil-calisir" className="mt-16">
          <h2 className="text-2xl font-semibold tracking-tight">Nasıl çalışır?</h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-300">
            Tanış’ta amaç “sonsuz chat” değil. Önce güven, sonra net plan.
          </p>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              {
                title: "1) Profil & Foto",
                desc: "En az 3 foto yükle. Yüz görünümü şart. Sahte profiller elenir.",
              },
              {
                title: "2) Eşleşme",
                desc: "Beğen/geç ile eşleş. Kota/dengeler kaliteyi korur.",
              },
              {
                title: "3) Planla & Görüş",
                desc: "Eşleşme sonrası buluşma planı. Doğrulama yoksa mesaj açılmaz.",
              },
            ].map((x) => (
              <div key={x.title} className="rounded-3xl border border-white/10 bg-white/5 p-6">
                <div className="text-sm font-semibold text-white/90">{x.title}</div>
                <div className="mt-2 text-sm text-zinc-300">{x.desc}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Waitlist */}
        <section id="bekleme-listesi" className="mt-16">
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-8">
            <h2 className="text-2xl font-semibold tracking-tight">Bekleme listesi</h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-300">
              Tanış kapalı beta. Şehir ve denge kotasıyla açıyoruz. E-posta bırak, açılır açılmaz haber verelim.
            </p>

            <form
              className="mt-6 flex flex-col gap-3 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                alert("Bekleme listesi backend’i henüz yok. Bir sonraki adımda Supabase ile bağlayacağız.");
              }}
            >
              <input
                type="email"
                required
                placeholder="E-posta adresin"
                className="w-full rounded-2xl border border-white/15 bg-zinc-950/40 px-4 py-3 text-sm text-white placeholder:text-zinc-500 outline-none focus:ring-2 focus:ring-white/25"
              />
              <button
                type="submit"
                className="rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-zinc-950 hover:bg-zinc-200"
              >
                Listeye gir
              </button>
            </form>

            <div className="mt-4 text-xs text-zinc-400">
              Spam yok. İstediğin zaman çıkarsın.
            </div>
          </div>
        </section>

        <footer className="mt-14 border-t border-white/10 pt-8 text-xs text-zinc-400">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>© {new Date().getFullYear()} Tanış</div>
            <div className="flex gap-4">
              <a className="hover:text-zinc-200" href="#">
                KVKK / Gizlilik (yakında)
              </a>
              <a className="hover:text-zinc-200" href="#">
                Kullanım Şartları (yakında)
              </a>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
