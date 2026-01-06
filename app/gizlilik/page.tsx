import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Gizlilik ve Güvenlik | Tanış.to",
  description: "Tanış.to kullanıcı gizliliğini ve veri güvenliğini ön planda tutar.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white text-zinc-900">
      <main className="mx-auto max-w-5xl px-6 py-16">
        <h1 className="text-4xl font-bold mb-6">Gizlilik Önceliğimizdir</h1>

        <div className="space-y-8 text-zinc-700 leading-relaxed">
          <section>
            <h2 className="text-2xl font-semibold mb-4">Veri Güvenliği</h2>
            <p>
              Tanış.to olarak kişisel verilerinizin güvenliğini en üst düzeyde tutuyoruz.
              Tüm bilgileriniz şifreli bağlantılarla korunur ve güvenli sunucularda
              saklanır. Modern güvenlik standartlarını kullanarak verilerinizi korumak
              için elimizden geleni yaparız.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Veri Toplama ve Kullanım</h2>
            <p>
              Platformumuzu kullanırken paylaştığınız bilgiler yalnızca size daha iyi
              hizmet vermek için kullanılır. Kişisel verileriniz asla üçüncü taraflarla
              paylaşılmaz veya satılmaz. Verileriniz sadece platform içi eşleşme ve
              iletişim için kullanılır.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">KVKK Uyumu</h2>
            <p>
              6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında
              haklarınıza sahibiz. Verilerinizin işlenip işlenmediğini öğrenme,
              düzeltme veya silme talebinde bulunma haklarınız bulunmaktadır.
              Taleplerinizi en kısa sürede değerlendiririz.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">İletişim ve Spam Politikası</h2>
            <p>
              Size sadece platform ile ilgili önemli güncellemeler ve bilgilendirmeler
              için e-posta göndeririz. Spam yapmayız ve istenmeyen mesajlar yollamayız.
              İstediğiniz zaman bildirim ayarlarınızı değiştirebilir veya iletişimi
              tamamen kapatabilirsiniz.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Veri Silme</h2>
            <p>
              Hesabınızı ve tüm kişisel verilerinizi istediğiniz zaman silebilirsiniz.
              Silme talebi verildiğinde, verileriniz en geç 30 gün içinde sistemimizden
              kalıcı olarak silinir.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">İletişim</h2>
            <p>
              Gizlilik politikamız hakkında sorularınız için:{" "}
              <a href="mailto:privacy@tanis.to" className="text-zinc-900 underline">
                privacy@tanis.to
              </a>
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
