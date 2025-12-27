import Link from "next/link";

export const metadata = {
  title: "Gizlilik Politikası - Tanış",
  description: "Tanış gizlilik politikası ve KVKK uyum bilgileri",
};

export default function PrivacyPage() {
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
        <h1 className="text-3xl font-semibold tracking-tight">Gizlilik Politikası</h1>
        <p className="mt-3 text-sm text-zinc-400">Son güncelleme: {new Date().toLocaleDateString("tr-TR")}</p>

        <div className="mt-10 space-y-8 text-zinc-300">
          {/* Giriş */}
          <section>
            <h2 className="text-xl font-semibold text-white">Giriş</h2>
            <p className="mt-3 leading-relaxed">
              Tanış olarak gizliliğinize önem veriyoruz. Bu politika, hangi verileri topladığımızı,
              nasıl kullandığımızı ve haklarınızı açıklar.
            </p>
          </section>

          {/* Toplanan Veriler */}
          <section>
            <h2 className="text-xl font-semibold text-white">Toplanan Veriler</h2>
            <p className="mt-3 leading-relaxed">
              Bekleme listesine katıldığınızda aşağıdaki bilgileri topluyoruz:
            </p>
            <ul className="mt-4 space-y-2 list-disc list-inside text-zinc-300">
              <li><b>E-posta adresiniz:</b> Beta daveti göndermek için</li>
              <li><b>Seçtiğiniz mod:</b> Dating, BFF veya Sosyal (ilgi alanınızı anlamak için)</li>
              <li><b>Zaman damgası:</b> Kayıt tarihiniz</li>
              <li><b>IP adresi ve tarayıcı bilgisi (opsiyonel):</b> Güvenlik ve spam önleme amaçlı</li>
            </ul>
          </section>

          {/* Kullanım Amacı */}
          <section>
            <h2 className="text-xl font-semibold text-white">Verilerin Kullanım Amacı</h2>
            <p className="mt-3 leading-relaxed">
              Topladığımız veriler yalnızca aşağıdaki amaçlarla kullanılır:
            </p>
            <ul className="mt-4 space-y-2 list-disc list-inside text-zinc-300">
              <li>Beta döneminde size davet göndermek</li>
              <li>Ürün güncellemeleri ve önemli bilgilendirmeler yapmak</li>
              <li>Spam ve kötüye kullanımı önlemek</li>
            </ul>
            <p className="mt-4 leading-relaxed">
              <b className="text-white">Önemli:</b> Verilerinizi üçüncü taraflarla paylaşmıyoruz, satmıyoruz
              veya pazarlama amacıyla kullanmıyoruz.
            </p>
          </section>

          {/* Saklama Süresi */}
          <section>
            <h2 className="text-xl font-semibold text-white">Saklama Süresi</h2>
            <p className="mt-3 leading-relaxed">
              Bekleme listesi verilerinizi beta dönemi boyunca saklıyoruz. Beta sonrası:
            </p>
            <ul className="mt-4 space-y-2 list-disc list-inside text-zinc-300">
              <li>Davet kabul edenler: hesap aktif olduğu sürece veriler saklanır</li>
              <li>Davet kabul etmeyenler: verileriniz 6 ay sonra otomatik olarak silinir</li>
            </ul>
          </section>

          {/* Güvenlik */}
          <section>
            <h2 className="text-xl font-semibold text-white">Güvenlik</h2>
            <p className="mt-3 leading-relaxed">
              Verilerinizi korumak için:
            </p>
            <ul className="mt-4 space-y-2 list-disc list-inside text-zinc-300">
              <li>HTTPS şifrelemesi kullanıyoruz</li>
              <li>Erişim kontrolleri ve güvenli sunucularda saklama</li>
              <li>Düzenli güvenlik güncellemeleri</li>
            </ul>
          </section>

          {/* Haklarınız (KVKK) */}
          <section>
            <h2 className="text-xl font-semibold text-white">Haklarınız (KVKK Uyumu)</h2>
            <p className="mt-3 leading-relaxed">
              6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında aşağıdaki haklara sahipsiniz:
            </p>
            <ul className="mt-4 space-y-2 list-disc list-inside text-zinc-300">
              <li>Kişisel verilerinizin işlenip işlenmediğini öğrenme</li>
              <li>İşlenmişse buna ilişkin bilgi talep etme</li>
              <li>Verilerin işlenme amacını ve bunların amacına uygun kullanılıp kullanılmadığını öğrenme</li>
              <li>Yurt içinde veya yurt dışında verilerinizin aktarıldığı üçüncü kişileri bilme</li>
              <li>Verilerin eksik veya yanlış işlenmiş olması halinde düzeltilmesini isteme</li>
              <li>Verilerinizin silinmesini veya yok edilmesini talep etme</li>
            </ul>
          </section>

          {/* Silme Talebi */}
          <section>
            <h2 className="text-xl font-semibold text-white">Veri Silme Talebi</h2>
            <p className="mt-3 leading-relaxed">
              Bekleme listesinden çıkmak veya verilerinizin silinmesini talep etmek için:
            </p>
            <p className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4">
              <a href="mailto:privacy@tanis.to" className="text-white hover:underline">
                privacy@tanis.to
              </a>{" "}
              adresine e-posta gönderin.
            </p>
            <p className="mt-4 text-sm text-zinc-400">
              Taleplerinizi en geç 30 gün içinde yanıtlıyoruz.
            </p>
          </section>

          {/* İletişim */}
          <section>
            <h2 className="text-xl font-semibold text-white">İletişim</h2>
            <p className="mt-3 leading-relaxed">
              Gizlilik politikamız hakkında sorularınız için:
            </p>
            <ul className="mt-4 space-y-2 text-zinc-300">
              <li>E-posta: <a href="mailto:hi@tanis.to" className="text-white hover:underline">hi@tanis.to</a></li>
              <li>Gizlilik konuları: <a href="mailto:privacy@tanis.to" className="text-white hover:underline">privacy@tanis.to</a></li>
            </ul>
          </section>

          {/* Güncelleme */}
          <section>
            <h2 className="text-xl font-semibold text-white">Politika Güncellemeleri</h2>
            <p className="mt-3 leading-relaxed">
              Bu gizlilik politikasını zaman zaman güncelleyebiliriz. Önemli değişiklikler için
              e-posta ile bilgilendirme yapacağız.
            </p>
          </section>
        </div>

        {/* Footer */}
        <div className="mt-16 border-t border-white/10 pt-8 text-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-zinc-950 hover:bg-zinc-200"
          >
            Ana Sayfaya Dön
          </Link>
        </div>
      </main>
    </div>
  );
}
