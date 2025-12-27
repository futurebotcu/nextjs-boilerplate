"use client";
import { useState, type FormEvent } from "react";

export default function Home() {
  const [email, setEmail] = useState("");
  const [mode, setMode] = useState<"dating" | "bff" | "social">("dating");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error" | "duplicate">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus("loading");
    setErrorMessage("");

    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, mode }),
      });

      const data = await res.json();

      if (res.ok) {
        if (data.duplicate) {
          setStatus("duplicate");
        } else {
          setStatus("success");
        }
        setEmail("");
      } else {
        setStatus("error");
        setErrorMessage(data.error || "Bir hata oluştu");
      }
    } catch (err) {
      setStatus("error");
      setErrorMessage("Bağlantı hatası");
    }
  };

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

            <form className="mt-6" onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="mb-2 block text-sm font-medium text-zinc-300">
                  Ne için katılmak istiyorsun?
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { value: "dating" as const, label: "Dating", desc: "Romantik ilişki" },
                    { value: "bff" as const, label: "BFF", desc: "Yakın arkadaşlık" },
                    { value: "social" as const, label: "Sosyal", desc: "Genel sosyalleşme" },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setMode(option.value)}
                      className={`rounded-2xl border px-5 py-2.5 text-sm font-medium transition-colors ${
                        mode === option.value
                          ? "border-white bg-white text-zinc-950"
                          : "border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10"
                      }`}
                    >
                      <div>{option.label}</div>
                      <div className={`text-xs ${mode === option.value ? "text-zinc-600" : "text-zinc-500"}`}>
                        {option.desc}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="E-posta adresin"
                  disabled={status === "loading"}
                  className="w-full rounded-2xl border border-white/15 bg-zinc-950/40 px-4 py-3 text-sm text-white placeholder:text-zinc-500 outline-none focus:ring-2 focus:ring-white/25 disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={status === "loading"}
                  className="rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-zinc-950 hover:bg-zinc-200 disabled:opacity-50"
                >
                  {status === "loading" ? "Gönderiliyor..." : "Listeye gir"}
                </button>
              </div>

              {status === "success" && (
                <div className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
                  Harika! Bekleme listesine eklendin. Yakında haber vereceğiz.
                </div>
              )}

              {status === "duplicate" && (
                <div className="mt-4 rounded-2xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-sm text-blue-300">
                  Zaten kayıtlısın! Aynı e-posta ve mod ile daha önce kaydolmuşsun. Sıra sana geldiğinde haber vereceğiz.
                </div>
              )}

              {status === "error" && (
                <div className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                  {errorMessage}
                </div>
              )}

              <div className="mt-4 text-xs text-zinc-400">
                Spam yok. Verilerini sadece beta daveti için kullanıyoruz. İstediğin zaman listeden çıkabilirsin.
              </div>
            </form>
          </div>
        </section>

        {/* FAQ */}
        <section className="mt-16">
          <h2 className="text-2xl font-semibold tracking-tight">Sık sorulan sorular</h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-300">
            Tanış hakkında merak ettikleriniz
          </p>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
              <div className="text-base font-semibold text-white/90">
                Tanış diğer uygulamalardan nasıl farklı?
              </div>
              <div className="mt-3 text-sm leading-relaxed text-zinc-300">
                Tanış'ta amaç sonsuz mesajlaşma değil, gerçek buluşma. En az 3 foto ve yüz görünümü zorunlu.
                Doğrulama olmadan mesaj yok. Kalite ve güven odaklı.
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
              <div className="text-base font-semibold text-white/90">
                Davet sistemi nasıl çalışıyor?
              </div>
              <div className="mt-3 text-sm leading-relaxed text-zinc-300">
                İlk etapta kapalı beta. Şehir ve cinsiyet dengesi için kota ile açıyoruz.
                Bekleme listesine katıl, sıra sana geldiğinde haber verelim.
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
              <div className="text-base font-semibold text-white/90">
                Mobil uygulama var mı?
              </div>
              <div className="mt-3 text-sm leading-relaxed text-zinc-300">
                İlk sürüm tanis.to'da web olarak çıkıyor. Ardından kullanıcı geri bildirimleriyle
                Android ve iOS versiyonlarını paketleyip yayınlayacağız.
              </div>
            </div>
          </div>
        </section>

        <footer className="mt-14 border-t border-white/10 pt-8 text-xs text-zinc-400">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div>© {new Date().getFullYear()} Tanış</div>
              <div className="mt-1">
                İletişim: <a href="mailto:hi@tanis.to" className="text-zinc-300 hover:text-white">hi@tanis.to</a>
              </div>
            </div>
            <div className="flex gap-4">
              <a className="hover:text-zinc-200" href="/privacy">
                Gizlilik Politikası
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
