"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/context";

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoading, isAuthenticated, logout, isSocketConnected } = useAuth();

  // Redirect if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
    } else if (user?.status === "waitlisted" || user?.status === "pending") {
      router.push("/waitlist");
    } else if (user?.status === "suspended") {
      router.push("/suspended");
    }
  }, [isLoading, isAuthenticated, user, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-950/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400/20 to-amber-600/20 border border-amber-400/30 flex items-center justify-center">
                <span className="text-lg font-light text-amber-400">T</span>
              </div>
              <span className="text-lg font-semibold text-white">Tanis</span>
            </Link>

            <div className="flex items-center gap-4">
              {/* Socket status */}
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${isSocketConnected ? "bg-emerald-400" : "bg-zinc-600"}`} />
                <span className="text-xs text-zinc-500">{isSocketConnected ? "Online" : "Offline"}</span>
              </div>

              {/* User menu */}
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-amber-400/10 flex items-center justify-center">
                  {user.photoUrl ? (
                    <img src={user.photoUrl} alt={user.name} className="w-full h-full rounded-full object-cover" />
                  ) : (
                    <span className="text-amber-400 font-medium text-sm">{user.name.charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <button
                  onClick={() => logout()}
                  className="text-sm text-zinc-500 hover:text-zinc-300 transition-colors"
                >
                  Cikis
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-5xl mx-auto px-4 py-10">
        {/* Welcome */}
        <div className="mb-10">
          <h1 className="text-3xl font-semibold text-white mb-2">
            Hos geldin, {user.name}!
          </h1>
          <p className="text-zinc-500">
            Premium tanisma deneyimine hazir misin?
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          <div className="p-5 rounded-2xl bg-zinc-900/50 border border-zinc-800">
            <div className="text-2xl font-bold text-white">0</div>
            <div className="text-sm text-zinc-500">Eslesmeler</div>
          </div>
          <div className="p-5 rounded-2xl bg-zinc-900/50 border border-zinc-800">
            <div className="text-2xl font-bold text-white">0</div>
            <div className="text-sm text-zinc-500">Gorusmeler</div>
          </div>
          <div className="p-5 rounded-2xl bg-zinc-900/50 border border-zinc-800">
            <div className="text-2xl font-bold text-white">0</div>
            <div className="text-sm text-zinc-500">Bulusmalar</div>
          </div>
          <div className="p-5 rounded-2xl bg-zinc-900/50 border border-zinc-800">
            <div className="text-2xl font-bold text-amber-400">-</div>
            <div className="text-sm text-zinc-500">Elite Skor</div>
          </div>
        </div>

        {/* Quick actions */}
        <div className="grid md:grid-cols-2 gap-6 mb-10">
          {/* Discovery */}
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-400/10 to-transparent rounded-3xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative p-6 rounded-2xl bg-zinc-900/80 border border-zinc-800 hover:border-amber-400/30 transition-colors">
              <div className="w-14 h-14 rounded-2xl bg-amber-400/10 flex items-center justify-center mb-4">
                <svg className="w-7 h-7 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-white mb-2">Kesfet</h3>
              <p className="text-sm text-zinc-500 mb-4">Yeni insanlarla tanismaya basla</p>
              <Link
                href="/discover"
                className="inline-flex items-center gap-2 text-amber-400 text-sm hover:text-amber-300 transition-colors"
              >
                Kesfetmeye Basla
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
          </div>

          {/* Matches */}
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-400/10 to-transparent rounded-3xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative p-6 rounded-2xl bg-zinc-900/80 border border-zinc-800 hover:border-amber-400/30 transition-colors">
              <div className="w-14 h-14 rounded-2xl bg-amber-400/10 flex items-center justify-center mb-4">
                <svg className="w-7 h-7 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-white mb-2">Eslesmelerim</h3>
              <p className="text-sm text-zinc-500 mb-4">Gorusme bekleyen eslesmeler</p>
              <Link
                href="/matches"
                className="inline-flex items-center gap-2 text-amber-400 text-sm hover:text-amber-300 transition-colors"
              >
                Eslesmelerimi Gor
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
          </div>
        </div>

        {/* Profile completion */}
        {(!user.photoUrl || !user.bio) && (
          <div className="p-6 rounded-2xl bg-amber-400/5 border border-amber-400/20">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-400/10 flex items-center justify-center flex-shrink-0">
                <svg className="w-6 h-6 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-medium text-amber-400 mb-1">Profilini Tamamla</h3>
                <p className="text-sm text-zinc-400 mb-4">
                  Daha iyi eslesmeler icin profil fotografin ve biyografini ekle.
                </p>
                <Link
                  href="/profile/edit"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-amber-400/10 border border-amber-400/30 rounded-lg text-amber-400 text-sm hover:bg-amber-400/20 transition-colors"
                >
                  Profili Duzenle
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* How it works reminder */}
        <div className="mt-10 p-6 rounded-2xl bg-zinc-900/30 border border-zinc-800">
          <h3 className="text-lg font-medium text-white mb-4">Tanis Nasil Calisiyor?</h3>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-400/10 flex items-center justify-center flex-shrink-0">
                <span className="text-amber-400 text-sm font-medium">1</span>
              </div>
              <div>
                <div className="text-white text-sm font-medium">Kesfet</div>
                <div className="text-zinc-500 text-xs">Profillere goz at ve sec</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-400/10 flex items-center justify-center flex-shrink-0">
                <span className="text-amber-400 text-sm font-medium">2</span>
              </div>
              <div>
                <div className="text-white text-sm font-medium">5 Dakika Gorusme</div>
                <div className="text-zinc-500 text-xs">Video ile tanisma</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-400/10 flex items-center justify-center flex-shrink-0">
                <span className="text-amber-400 text-sm font-medium">3</span>
              </div>
              <div>
                <div className="text-white text-sm font-medium">Gercek Bulusma</div>
                <div className="text-zinc-500 text-xs">GPS check-in ile onayla</div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
