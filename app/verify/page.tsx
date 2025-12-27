import Link from "next/link";

export const metadata = {
  title: "Doğrulama - Tanış",
  description: "Tanış kimlik doğrulama süreci",
};

export default function VerifyPage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50">
      {/* Header */}
      <header className="border-b border-white/10 bg-zinc-950/70 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-2xl bg-white/10 ring-1 ring-white/15" />
            <div className="text-base font-semibold tracking-tight">Tanış</div>
          </Link>
          <Link
            href="/"
            className="rounded-full border border-white/15 px-4 py-2 text-sm text-zinc-100 hover:bg-white/5"
          >
            Ana Sayfa
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto max-w-4xl px-5 py-16">
        <div className="rounded-3xl border border-white/10 bg-gradient-to-b from-white/10 to-white/5 p-8 sm:p-12">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs text-amber-300">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            Kapalı Beta - Henüz Aktif Değil
          </div>

          {/* Heading */}
          <h1 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl">
            Kimlik Doğrulama
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-zinc-300">
            Tanış'ta güven ve kalite odaklıyız. Bu yüzden tüm kullanıcıların kimlik doğrulaması
            yapması gerekiyor.
          </p>

          {/* How it works */}
          <div className="mt-10 space-y-6">
            <h2 className="text-xl font-semibold">Doğrulama Nasıl Çalışacak?</h2>

            <div className="space-y-4">
              {[
                {
                  step: "1",
                  title: "Selfie Video Kaydı",
                  desc: "Canlı bir selfie video kaydedeceksin (5-10 saniye). Bu, gerçek bir kişi olduğunu doğrular.",
                },
                {
                  step: "2",
                  title: "Yüz Kontrolü",
                  desc: "Profil fotoğraflarındaki yüz ile selfie videosu karşılaştırılır. Aynı kişi olduğunu garanti eder.",
                },
                {
                  step: "3",
                  title: "Manuel İnceleme (Beta)",
                  desc: "İlk beta döneminde, ekibimiz manuel olarak onay verecek. İlerleyen süreçte otomatik hale gelecek.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="flex gap-4 rounded-2xl border border-white/10 bg-white/5 p-5"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-lg font-semibold ring-1 ring-white/15">
                    {item.step}
                  </div>
                  <div>
                    <div className="font-semibold text-white">{item.title}</div>
                    <div className="mt-1 text-sm text-zinc-300">{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Why verification */}
          <div className="mt-10 rounded-2xl border border-white/10 bg-zinc-950/40 p-6">
            <h3 className="text-lg font-semibold text-white">Neden Doğrulama?</h3>
            <ul className="mt-4 space-y-2 text-sm text-zinc-300">
              <li className="flex gap-2">
                <span className="text-emerald-400">✓</span>
                <span>Sahte profilleri engeller</span>
              </li>
              <li className="flex gap-2">
                <span className="text-emerald-400">✓</span>
                <span>Güvenli bir topluluk oluşturur</span>
              </li>
              <li className="flex gap-2">
                <span className="text-emerald-400">✓</span>
                <span>Kaliteli eşleşmeler sağlar</span>
              </li>
              <li className="flex gap-2">
                <span className="text-emerald-400">✓</span>
                <span>Doğrulama olmadan mesajlaşma yok</span>
              </li>
            </ul>
          </div>

          {/* Privacy note */}
          <div className="mt-10 rounded-2xl border border-blue-500/30 bg-blue-500/10 p-5">
            <div className="flex gap-3">
              <div className="text-2xl">🔒</div>
              <div>
                <div className="font-semibold text-blue-300">Gizliliğin Garantisi</div>
                <div className="mt-2 text-sm text-blue-200">
                  Selfie videolarını sadece doğrulama için kullanıyoruz. Onay sonrası videolar güvenli
                  şekilde saklanır, asla paylaşılmaz. İstediğin zaman silinmesini talep edebilirsin.
                </div>
                <div className="mt-3">
                  <Link href="/privacy" className="text-sm text-white hover:underline">
                    Gizlilik Politikamız →
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* CTA */}
          <div className="mt-10 text-center">
            <div className="mb-4 text-sm text-zinc-400">
              Doğrulama özelliği beta açılışıyla birlikte aktif olacak.
            </div>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-2xl bg-white px-6 py-3 text-sm font-semibold text-zinc-950 hover:bg-zinc-200"
            >
              Bekleme Listesine Katıl
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
