import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Tanış | Vizyonumuz",
  description:
    "Tanış neden kuruldu? Vizyonumuz, değerlerimiz ve durduğumuz yer.",
};

export default function VisionPage() {
  return (
    <div className="min-h-screen bg-white text-zinc-900">
      <main className="mx-auto max-w-5xl px-6 py-16">
        <h1 className="text-4xl font-bold mb-6">Vizyonumuz</h1>

        <p className="max-w-2xl text-lg text-zinc-600 mb-12">
          Tanış, kadınların dijital ortamda kendini güvende hissedebileceği
          saygılı ve kontrollü bir iletişim alanı yaratmak için kuruldu.
        </p>

        <section className="space-y-10">
          <div>
            <h3 className="text-xl font-semibold mb-3">
              Küçük Ama Kaliteli Topluluk
            </h3>
            <p className="text-zinc-600 leading-relaxed">
              Milyonlarca kullanıcı yerine, binlerce kaliteli ve saygılı
              kullanıcıyı hedefliyoruz. Büyüklükten çok kalite bizim
              önceliğimizdir.
            </p>
          </div>

          <div>
            <h3 className="text-xl font-semibold mb-3">
              Saygı Temelli İletişim
            </h3>
            <p className="text-zinc-600 leading-relaxed">
              Platformumuzda her iletişim karşılıklı rıza ve saygı çerçevesinde
              gerçekleşir. Tacize karşı sıfır tolerans politikası uygularız.
            </p>
          </div>

          <div>
            <h3 className="text-xl font-semibold mb-3">
              Uzun Vadeli Sürdürülebilirlik
            </h3>
            <p className="text-zinc-600 leading-relaxed">
              Hızlı büyüme ve kısa vadeli kazançlar yerine, güvene dayalı,
              sürdürülebilir bir platform inşa ediyoruz.
            </p>
          </div>
        </section>

        <section className="border-t border-zinc-200 mt-16 pt-12 space-y-6">
          <h2 className="text-2xl font-semibold">Şeffaflık Taahhütlerimiz</h2>

          <div className="rounded-lg bg-zinc-50 p-6 border-l-4 border-zinc-900">
            <h3 className="font-semibold mb-2">Verilerinizi Asla Satmayız</h3>
            <p className="text-zinc-600 leading-relaxed">
              Kişisel verileriniz size aittir. Hiçbir koşulda üçüncü taraflara
              satılmaz veya pazarlama amacıyla kullanılmaz.
            </p>
          </div>

          <div className="rounded-lg bg-zinc-50 p-6 border-l-4 border-zinc-900">
            <h3 className="font-semibold mb-2">Spam Odaklı Büyüme Yok</h3>
            <p className="text-zinc-600 leading-relaxed">
              Agresif pazarlama, manipülatif bildirimler veya rahatsız edici
              taktikler kullanmayız.
            </p>
          </div>

          <div className="rounded-lg bg-zinc-50 p-6 border-l-4 border-zinc-900">
            <h3 className="font-semibold mb-2">Açık İletişim</h3>
            <p className="text-zinc-600 leading-relaxed">
              Platformla ilgili tüm önemli değişiklikleri kullanıcılarımızla
              açıkça paylaşırız.
            </p>
          </div>
        </section>

        <div className="mt-16">
          <Link
            href="/"
            className="text-sm text-zinc-600 hover:text-zinc-900"
          >
            ← Ana sayfaya dön
          </Link>
        </div>
      </main>
    </div>
  );
}
