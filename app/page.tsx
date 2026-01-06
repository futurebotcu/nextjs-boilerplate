import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Tanış.to | Güvenli ve Modern Tanışma Platformu",
  description: "Tanış.to, gizlilik odaklı ve modern bir tanışma deneyimi sunar. Gerçek insanlar, gerçek bağlantılar.",
};

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white text-zinc-900">
      <header className="border-b border-zinc-200">
        <div className="mx-auto max-w-5xl px-6 py-4">
          <nav className="flex items-center justify-between">
            <Link href="/" className="text-xl font-semibold">
              Tanış.to
            </Link>
            <div className="flex items-center gap-6">
              <Link href="/nasil-calisir" className="text-sm text-zinc-600 hover:text-zinc-900">
                Nasıl Çalışır
              </Link>
              <Link href="/vizyon" className="text-sm text-zinc-600 hover:text-zinc-900">
                Vizyon
              </Link>
              <Link href="/gizlilik" className="text-sm text-zinc-600 hover:text-zinc-900">
                Gizlilik
              </Link>
            </div>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6">
        <section className="py-16 md:py-24">
          <h1 className="text-4xl font-bold leading-tight md:text-5xl lg:text-6xl">
            Gerçek Bağlantılar İçin Tanış.to
          </h1>

          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-zinc-600">
            Modern, güvenli ve gizlilik odaklı tanışma deneyimi. Tanış.to ile gerçek insanlarla
            anlamlı bağlantılar kurabilir, güvenle tanışabilirsiniz.
          </p>

          <div className="mt-10">
            <button className="rounded-lg bg-zinc-900 px-8 py-3 text-base font-medium text-white hover:bg-zinc-800">
              Yakında Başlıyoruz
            </button>
          </div>
        </section>

        <section className="border-t border-zinc-200 py-16">
          <h2 className="text-2xl font-semibold mb-8">Neden Tanış.to?</h2>

          <div className="grid gap-8 md:grid-cols-3">
            <div>
              <h3 className="text-lg font-semibold mb-3">Güven</h3>
              <p className="text-zinc-600 leading-relaxed">
                Doğrulanmış profiller ve güvenli ortam ile tanışmanın güvenli yolu.
                Her kullanıcı gerçek, her profil kontrollü.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-3">Gizlilik</h3>
              <p className="text-zinc-600 leading-relaxed">
                Verileriniz size ait. Kişisel bilgileriniz korunur, asla satılmaz.
                Tam kontrol sizde.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-3">Sadelik</h3>
              <p className="text-zinc-600 leading-relaxed">
                Karmaşık özellikler yok, sadece gerçek tanışma. Sade ve kullanıcı
                dostu arayüz.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-200">
        <div className="mx-auto max-w-5xl px-6 py-8">
          <div className="flex flex-col items-center justify-between gap-4 text-sm text-zinc-600 md:flex-row">
            <p>© {new Date().getFullYear()} Tanış.to — Tüm hakları saklıdır.</p>
            <div className="flex gap-6">
              <Link href="/nasil-calisir" className="hover:text-zinc-900">
                Nasıl Çalışır
              </Link>
              <Link href="/vizyon" className="hover:text-zinc-900">
                Vizyon
              </Link>
              <Link href="/gizlilik" className="hover:text-zinc-900">
                Gizlilik
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
