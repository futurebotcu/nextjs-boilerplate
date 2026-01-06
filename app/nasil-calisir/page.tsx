import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Tanış.to Nasıl Çalışır?",
  description: "Tanış.to'nun nasıl çalıştığını, gizlilik ve güvenlik adımlarını öğrenin.",
};

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-white text-zinc-900">
      <main className="mx-auto max-w-5xl px-6 py-16">
        <h1 className="text-4xl font-bold mb-6">Tanış.to Nasıl Çalışır?</h1>

        <p className="max-w-2xl text-lg text-zinc-600 mb-12">
          Tanış.to, modern ve güvenli tanışma deneyimini üç basit adımda sunar.
        </p>

        <div className="space-y-12">
          <section>
            <h2 className="text-2xl font-semibold mb-4">1. Güvenli Kayıt</h2>
            <p className="text-zinc-600 leading-relaxed">
              Profilinizi oluşturun ve kimlik doğrulaması yapın. Her kullanıcı
              doğrulanır, böylece güvenli bir ortam sağlanır. Kişisel bilgileriniz
              şifrelenir ve korunur.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">2. Anlamlı Eşleşmeler</h2>
            <p className="text-zinc-600 leading-relaxed">
              İlgi alanlarınız ve tercihleriniz doğrultusunda size uygun kişilerle
              eşleşin. Algoritma gerçek uyumu ön planda tutar. Kaliteli eşleşmeler,
              gerçek bağlantılar.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">3. Güvenle Tanışın</h2>
            <p className="text-zinc-600 leading-relaxed">
              Güvenli mesajlaşma ile tanışın, sonra buluşun. Gizliliğiniz her zaman
              korunur. İstemediğiniz kişileri engelleyebilir, her zaman kontrolü
              elinizde tutarsınız.
            </p>
          </section>
        </div>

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
