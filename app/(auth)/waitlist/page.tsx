"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/context";

export default function WaitlistPage() {
  const router = useRouter();
  const { user, isLoading, isAuthenticated, logout, accessToken } = useAuth();
  const [position, setPosition] = useState<number | null>(null);
  const [totalAhead, setTotalAhead] = useState<number | null>(null);

  // Redirect if not authenticated or if user is active
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
    } else if (user?.status === "active") {
      router.push("/dashboard");
    }
  }, [isLoading, isAuthenticated, user, router]);

  // Fetch waitlist position
  useEffect(() => {
    if (!accessToken) return;

    const fetchPosition = async () => {
      try {
        const res = await fetch("/api/v1/waitlist/position", {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (res.ok) {
          const data = await res.json();
          setPosition(data.position);
          setTotalAhead(data.totalAhead);
        }
      } catch (error) {
        console.error("Failed to fetch position:", error);
      }
    };

    fetchPosition();
    // Poll every 30 seconds
    const interval = setInterval(fetchPosition, 30000);
    return () => clearInterval(interval);
  }, [accessToken]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin" />
      </div>
    );
  }

  const displayPosition = position ?? user?.waitlistPosition ?? 0;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg text-center">
        {/* Animated background element */}
        <div className="relative mb-12">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-48 h-48 rounded-full bg-amber-400/5 animate-pulse" />
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-32 h-32 rounded-full bg-amber-400/10 animate-pulse delay-150" />
          </div>
          <div className="relative w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-amber-400/20 to-amber-600/20 border border-amber-400/30 flex items-center justify-center">
            <span className="text-4xl">&#128293;</span>
          </div>
        </div>

        {/* Title */}
        <h1 className="text-3xl font-semibold text-white mb-4">
          Bekleme Listesindeksin
        </h1>

        {/* Position display */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-3 px-6 py-4 rounded-2xl bg-zinc-900/80 border border-zinc-800">
            <span className="text-zinc-400">Siranda:</span>
            <span className="text-4xl font-bold text-amber-400">#{displayPosition}</span>
          </div>
        </div>

        {/* Description */}
        <p className="text-zinc-400 leading-relaxed max-w-md mx-auto mb-8">
          Tanis'ta kaliteyi korumak icin %50-%50 cinsiyet dengesi uyguluyoruz.
          Siraya gore aktive edileceksin. Bu genellikle 24-48 saat icerisinde gerceklesir.
        </p>

        {/* Info cards */}
        <div className="grid grid-cols-2 gap-4 mb-10">
          <div className="p-5 rounded-2xl bg-zinc-900/50 border border-zinc-800">
            <div className="text-2xl mb-2">&#128274;</div>
            <div className="text-sm text-zinc-400">Guvenli</div>
            <div className="text-xs text-zinc-600 mt-1">Dogrulanmis profiller</div>
          </div>
          <div className="p-5 rounded-2xl bg-zinc-900/50 border border-zinc-800">
            <div className="text-2xl mb-2">&#9878;</div>
            <div className="text-sm text-zinc-400">Dengeli</div>
            <div className="text-xs text-zinc-600 mt-1">50/50 cinsiyet orani</div>
          </div>
        </div>

        {/* What happens next */}
        <div className="text-left p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800 mb-8">
          <h3 className="text-lg font-medium text-white mb-4">Sirada Ne Var?</h3>
          <ul className="space-y-3">
            <li className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-amber-400/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-amber-400 text-xs">1</span>
              </div>
              <div>
                <div className="text-zinc-300 text-sm">Aktivasyon bildirimi</div>
                <div className="text-zinc-600 text-xs">E-posta ile bilgilendirileceksin</div>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-amber-400/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-amber-400 text-xs">2</span>
              </div>
              <div>
                <div className="text-zinc-300 text-sm">Profil tamamlama</div>
                <div className="text-zinc-600 text-xs">Foto ve biyografi ekleme</div>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-amber-400/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-amber-400 text-xs">3</span>
              </div>
              <div>
                <div className="text-zinc-300 text-sm">Eslesmeler</div>
                <div className="text-zinc-600 text-xs">5 dakikalik video gorusmeler</div>
              </div>
            </li>
          </ul>
        </div>

        {/* User info */}
        {user && (
          <div className="p-4 rounded-xl bg-zinc-800/50 border border-zinc-700/50 mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-400/10 flex items-center justify-center">
                  <span className="text-amber-400 font-medium">{user.name.charAt(0).toUpperCase()}</span>
                </div>
                <div className="text-left">
                  <div className="text-white text-sm font-medium">{user.name}</div>
                  <div className="text-zinc-500 text-xs">{user.email}</div>
                </div>
              </div>
              <div className="text-xs text-zinc-500 capitalize">
                {user.mode === "serious" ? "Ciddi" : user.mode === "casual" ? "Rahat" : "Sosyal"}
              </div>
            </div>
          </div>
        )}

        {/* Logout */}
        <button
          onClick={() => logout()}
          className="text-sm text-zinc-500 hover:text-zinc-400 transition-colors"
        >
          Cikis Yap
        </button>

        {/* Back to home */}
        <div className="mt-6">
          <Link href="/" className="text-sm text-zinc-600 hover:text-zinc-500 transition-colors">
            Ana sayfaya don
          </Link>
        </div>
      </div>
    </div>
  );
}
