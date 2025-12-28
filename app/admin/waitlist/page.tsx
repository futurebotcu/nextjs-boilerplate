import Link from "next/link";
import { getAllWaitlistEntries, WaitlistEntry } from "@/lib/db";

export const runtime = "nodejs";

function getWaitlistData(): WaitlistEntry[] {
  return getAllWaitlistEntries();
}

export default async function AdminWaitlistPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const entries = getWaitlistData();

  // Filter by mode
  let filtered = entries;
  if (params.mode && params.mode !== "all") {
    filtered = filtered.filter((e) => e.mode === params.mode);
  }

  // Search by email
  if (params.q) {
    const query = params.q.toLowerCase();
    filtered = filtered.filter((e) => e.email.toLowerCase().includes(query));
  }

  // Sort: newest first
  filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  // Pagination
  const ITEMS_PER_PAGE = 50;
  const currentPage = Math.max(1, parseInt(params.page || "1", 10));
  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedEntries = filtered.slice(startIndex, endIndex);

  const stats = {
    total: entries.length,
    dating: entries.filter((e) => e.mode === "dating").length,
    bff: entries.filter((e) => e.mode === "bff").length,
    social: entries.filter((e) => e.mode === "social").length,
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50">
      {/* Header */}
      <header className="border-b border-white/10 bg-zinc-950/70 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-2xl bg-white/10 ring-1 ring-white/15" />
              <div className="text-base font-semibold tracking-tight">Tanış Admin</div>
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="/api/admin/waitlist/csv"
              className="rounded-2xl border border-white/15 bg-white/5 px-4 py-2 text-sm hover:bg-white/10"
            >
              CSV İndir
            </a>
            <Link
              href="/"
              className="rounded-2xl border border-white/15 px-4 py-2 text-sm hover:bg-white/5"
            >
              Ana Sayfa
            </Link>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto max-w-7xl px-5 py-10">
        <h1 className="text-3xl font-semibold tracking-tight">Waitlist Yönetimi</h1>

        {/* Stats */}
        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          {[
            { label: "Toplam", value: stats.total, color: "white" },
            { label: "Dating", value: stats.dating, color: "pink" },
            { label: "BFF", value: stats.bff, color: "blue" },
            { label: "Sosyal", value: stats.social, color: "emerald" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-white/10 bg-white/5 p-4"
            >
              <div className="text-xs text-zinc-400">{stat.label}</div>
              <div className="mt-2 text-2xl font-semibold text-white">{stat.value}</div>
            </div>
          ))}
        </div>

        {/* Summary Stats */}
        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="text-xs text-zinc-400">Toplam Kayıt</div>
            <div className="mt-1 text-xl font-semibold text-white">{entries.length}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="text-xs text-zinc-400">Filtrelenmiş</div>
            <div className="mt-1 text-xl font-semibold text-white">{filtered.length}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="text-xs text-zinc-400">Son Kayıt</div>
            <div className="mt-1 text-sm font-medium text-white">
              {entries.length > 0
                ? new Date(entries[0].timestamp).toLocaleString("tr-TR", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "—"}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <form className="flex-1">
            <input
              type="search"
              name="q"
              placeholder="E-posta ara..."
              defaultValue={params.q || ""}
              className="w-full rounded-2xl border border-white/15 bg-zinc-950/40 px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 outline-none focus:ring-2 focus:ring-white/25"
            />
          </form>

          <div className="flex gap-2">
            {["all", "dating", "bff", "social"].map((mode) => (
              <Link
                key={mode}
                href={`?mode=${mode}${params.q ? `&q=${params.q}` : ""}`}
                className={`rounded-2xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                  (params.mode || "all") === mode
                    ? "border-white bg-white text-zinc-950"
                    : "border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10"
                }`}
              >
                {mode === "all" ? "Tümü" : mode.charAt(0).toUpperCase() + mode.slice(1)}
              </Link>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/5">
                <th className="px-4 py-3 text-left font-medium text-zinc-300">E-posta</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-300">Mod</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-300">Tarih</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-300">IP</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-300">UserAgent</th>
              </tr>
            </thead>
            <tbody>
              {paginatedEntries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-zinc-400">
                    Kayıt bulunamadı
                  </td>
                </tr>
              ) : (
                paginatedEntries.map((entry, idx) => {
                  const userAgent = entry.userAgent && entry.userAgent !== "unknown" ? entry.userAgent : "—";
                  const displayUA = userAgent.length > 60 ? userAgent.slice(0, 60) + "…" : userAgent;

                  return (
                    <tr key={idx} className="border-b border-white/5 hover:bg-white/5">
                      <td className="px-4 py-3 text-white">{entry.email}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                            entry.mode === "dating"
                              ? "bg-pink-500/20 text-pink-300"
                              : entry.mode === "bff"
                              ? "bg-blue-500/20 text-blue-300"
                              : "bg-emerald-500/20 text-emerald-300"
                          }`}
                        >
                          {entry.mode}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-zinc-300">
                        {new Date(entry.timestamp).toLocaleString("tr-TR")}
                      </td>
                      <td className="px-4 py-3 text-zinc-400 font-mono text-xs">
                        {entry.ip && entry.ip !== "unknown" ? entry.ip : "—"}
                      </td>
                      <td
                        className="px-4 py-3 text-zinc-400 font-mono text-xs max-w-[320px] truncate"
                        title={userAgent}
                      >
                        {displayUA}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-2">
            {currentPage > 1 && (
              <Link
                href={`?page=${currentPage - 1}${params.mode ? `&mode=${params.mode}` : ""}${params.q ? `&q=${params.q}` : ""}`}
                className="rounded-2xl border border-white/15 bg-white/5 px-4 py-2 text-sm hover:bg-white/10"
              >
                ← Önceki
              </Link>
            )}

            <div className="flex gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((p) => {
                  // Show first page, last page, current page, and pages around current
                  return (
                    p === 1 ||
                    p === totalPages ||
                    (p >= currentPage - 2 && p <= currentPage + 2)
                  );
                })
                .map((p, idx, arr) => {
                  // Add ellipsis if there's a gap
                  const prevPage = arr[idx - 1];
                  const showEllipsis = prevPage && p - prevPage > 1;

                  return (
                    <div key={p} className="flex items-center gap-1">
                      {showEllipsis && (
                        <span className="px-2 text-zinc-500">...</span>
                      )}
                      <Link
                        href={`?page=${p}${params.mode ? `&mode=${params.mode}` : ""}${params.q ? `&q=${params.q}` : ""}`}
                        className={`rounded-lg px-3 py-1.5 text-sm ${
                          p === currentPage
                            ? "bg-white text-zinc-950 font-medium"
                            : "text-zinc-400 hover:bg-white/5"
                        }`}
                      >
                        {p}
                      </Link>
                    </div>
                  );
                })}
            </div>

            {currentPage < totalPages && (
              <Link
                href={`?page=${currentPage + 1}${params.mode ? `&mode=${params.mode}` : ""}${params.q ? `&q=${params.q}` : ""}`}
                className="rounded-2xl border border-white/15 bg-white/5 px-4 py-2 text-sm hover:bg-white/10"
              >
                Sonraki →
              </Link>
            )}
          </div>
        )}

        {/* Footer count */}
        <div className="mt-4 text-sm text-zinc-400">
          {filtered.length} kayıt gösteriliyor
          {filtered.length !== entries.length && ` (toplam ${entries.length})`}
          {totalPages > 1 && ` - Sayfa ${currentPage} / ${totalPages}`}
        </div>
      </main>
    </div>
  );
}
