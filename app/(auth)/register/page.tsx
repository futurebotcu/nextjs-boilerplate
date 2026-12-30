"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/context";

type Gender = "male" | "female";
type Mode = "serious" | "casual" | "social";

export default function RegisterPage() {
  const router = useRouter();
  const { isLoading, isAuthenticated, user, clearError } = useAuth();

  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form data
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [gender, setGender] = useState<Gender | null>(null);
  const [mode, setMode] = useState<Mode | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      redirectBasedOnStatus(user.status);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    clearError();
  }, [clearError]);

  const redirectBasedOnStatus = (status: string) => {
    switch (status) {
      case "waitlisted":
      case "pending":
        router.push("/waitlist");
        break;
      case "active":
        router.push("/dashboard");
        break;
      default:
        router.push("/dashboard");
    }
  };

  const validateStep1 = (): boolean => {
    if (!name.trim()) {
      setError("Isim gerekli");
      return false;
    }
    if (name.trim().length < 2) {
      setError("Isim en az 2 karakter olmali");
      return false;
    }
    if (!email.trim()) {
      setError("E-posta gerekli");
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Gecerli bir e-posta adresi girin");
      return false;
    }
    if (!password) {
      setError("Sifre gerekli");
      return false;
    }
    if (password.length < 8) {
      setError("Sifre en az 8 karakter olmali");
      return false;
    }
    if (password !== confirmPassword) {
      setError("Sifreler eslesmiyor");
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    if (!gender) {
      setError("Cinsiyet secimi gerekli");
      return false;
    }
    if (!mode) {
      setError("Mod secimi gerekli");
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    setError(null);
    if (validateStep1()) {
      setStep(2);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validateStep2()) return;

    setIsSubmitting(true);

    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          gender,
          mode,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.errors) {
          setError(Object.values(data.errors).join(", "));
        } else {
          setError(data.message || "Kayit basarisiz");
        }
        setIsSubmitting(false);
        return;
      }

      // Store auth data
      const expiresAt = Date.now() + data.expiresIn * 1000;
      localStorage.setItem(
        "tanis_auth",
        JSON.stringify({
          user: data.user,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          expiresAt,
        })
      );

      // Redirect based on status
      if (data.user.status === "waitlisted" || data.user.status === "pending") {
        router.push("/waitlist");
      } else {
        router.push("/dashboard");
      }
    } catch (err) {
      setError("Baglanti hatasi. Lutfen tekrar deneyin.");
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin" />
          <p className="text-zinc-400">Yukleniyor...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-10">
          <Link href="/" className="inline-block">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400/20 to-amber-600/20 border border-amber-400/30 flex items-center justify-center">
                <span className="text-2xl font-light text-amber-400">T</span>
              </div>
            </div>
            <h1 className="text-2xl font-semibold text-white tracking-tight">Tanis</h1>
          </Link>
          <p className="mt-2 text-zinc-500">Premium tanisma deneyimi</p>
        </div>

        {/* Progress indicator */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className={`w-8 h-1 rounded-full transition-colors ${step >= 1 ? "bg-amber-400" : "bg-zinc-700"}`} />
          <div className={`w-8 h-1 rounded-full transition-colors ${step >= 2 ? "bg-amber-400" : "bg-zinc-700"}`} />
        </div>

        {/* Form Card */}
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-400/10 to-transparent rounded-3xl blur-xl" />

          <div className="relative bg-zinc-900/80 backdrop-blur-xl border border-zinc-800 rounded-3xl p-8">
            <h2 className="text-xl font-medium text-white mb-2">
              {step === 1 ? "Hesap Olustur" : "Tercihlerini Sec"}
            </h2>
            <p className="text-sm text-zinc-500 mb-6">
              {step === 1 ? "Temel bilgilerini gir" : "Nasil tanismak istiyorsun?"}
            </p>

            <form onSubmit={step === 1 ? (e) => { e.preventDefault(); handleNextStep(); } : handleSubmit}>
              {step === 1 ? (
                <div className="space-y-4">
                  {/* Name */}
                  <div>
                    <label htmlFor="name" className="block text-sm text-zinc-400 mb-2">
                      Isim
                    </label>
                    <input
                      id="name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Adiniz"
                      autoComplete="name"
                      className="w-full px-4 py-3 bg-zinc-800/50 border border-zinc-700 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400/50 focus:ring-1 focus:ring-amber-400/20 transition-colors"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label htmlFor="email" className="block text-sm text-zinc-400 mb-2">
                      E-posta
                    </label>
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ornek@email.com"
                      autoComplete="email"
                      className="w-full px-4 py-3 bg-zinc-800/50 border border-zinc-700 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400/50 focus:ring-1 focus:ring-amber-400/20 transition-colors"
                    />
                  </div>

                  {/* Password */}
                  <div>
                    <label htmlFor="password" className="block text-sm text-zinc-400 mb-2">
                      Sifre
                    </label>
                    <div className="relative">
                      <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="En az 8 karakter"
                        autoComplete="new-password"
                        className="w-full px-4 py-3 pr-12 bg-zinc-800/50 border border-zinc-700 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400/50 focus:ring-1 focus:ring-amber-400/20 transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                      >
                        {showPassword ? (
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                          </svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label htmlFor="confirmPassword" className="block text-sm text-zinc-400 mb-2">
                      Sifre Tekrar
                    </label>
                    <input
                      id="confirmPassword"
                      type={showPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Sifreyi tekrar girin"
                      autoComplete="new-password"
                      className="w-full px-4 py-3 bg-zinc-800/50 border border-zinc-700 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400/50 focus:ring-1 focus:ring-amber-400/20 transition-colors"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Gender Selection */}
                  <div>
                    <label className="block text-sm text-zinc-400 mb-3">Cinsiyet</label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setGender("male")}
                        className={`p-4 rounded-xl border transition-all ${
                          gender === "male"
                            ? "bg-amber-400/10 border-amber-400/50 text-amber-400"
                            : "bg-zinc-800/50 border-zinc-700 text-zinc-400 hover:border-zinc-600"
                        }`}
                      >
                        <div className="text-2xl mb-2">&#9794;</div>
                        <div className="text-sm font-medium">Erkek</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setGender("female")}
                        className={`p-4 rounded-xl border transition-all ${
                          gender === "female"
                            ? "bg-amber-400/10 border-amber-400/50 text-amber-400"
                            : "bg-zinc-800/50 border-zinc-700 text-zinc-400 hover:border-zinc-600"
                        }`}
                      >
                        <div className="text-2xl mb-2">&#9792;</div>
                        <div className="text-sm font-medium">Kadin</div>
                      </button>
                    </div>
                  </div>

                  {/* Mode Selection */}
                  <div>
                    <label className="block text-sm text-zinc-400 mb-3">Ne ariyorsun?</label>
                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={() => setMode("serious")}
                        className={`w-full p-4 rounded-xl border text-left transition-all ${
                          mode === "serious"
                            ? "bg-amber-400/10 border-amber-400/50"
                            : "bg-zinc-800/50 border-zinc-700 hover:border-zinc-600"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-xl">&#128141;</span>
                          <div>
                            <div className={`font-medium ${mode === "serious" ? "text-amber-400" : "text-white"}`}>
                              Ciddi Iliski
                            </div>
                            <div className="text-xs text-zinc-500">Uzun vadeli, anlamli bir iliski</div>
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setMode("casual")}
                        className={`w-full p-4 rounded-xl border text-left transition-all ${
                          mode === "casual"
                            ? "bg-amber-400/10 border-amber-400/50"
                            : "bg-zinc-800/50 border-zinc-700 hover:border-zinc-600"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-xl">&#127881;</span>
                          <div>
                            <div className={`font-medium ${mode === "casual" ? "text-amber-400" : "text-white"}`}>
                              Rahat Tanisma
                            </div>
                            <div className="text-xs text-zinc-500">Bakalim nereye gider</div>
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setMode("social")}
                        className={`w-full p-4 rounded-xl border text-left transition-all ${
                          mode === "social"
                            ? "bg-amber-400/10 border-amber-400/50"
                            : "bg-zinc-800/50 border-zinc-700 hover:border-zinc-600"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-xl">&#129309;</span>
                          <div>
                            <div className={`font-medium ${mode === "social" ? "text-amber-400" : "text-white"}`}>
                              Sosyal Cevre
                            </div>
                            <div className="text-xs text-zinc-500">Yeni arkadasliklar ve networking</div>
                          </div>
                        </div>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Error message */}
              {error && (
                <div className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                  <p className="text-sm text-red-400">{error}</p>
                </div>
              )}

              {/* Buttons */}
              <div className="mt-6 flex gap-3">
                {step === 2 && (
                  <button
                    type="button"
                    onClick={() => { setStep(1); setError(null); }}
                    className="px-6 py-3 bg-zinc-800 text-zinc-300 rounded-xl hover:bg-zinc-700 transition-colors"
                  >
                    Geri
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-medium rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  {isSubmitting ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Kaydediliyor...
                    </span>
                  ) : step === 1 ? (
                    "Devam Et"
                  ) : (
                    "Kayit Ol"
                  )}
                </button>
              </div>
            </form>

            {/* Login link */}
            {step === 1 && (
              <>
                <div className="my-6 flex items-center gap-4">
                  <div className="flex-1 h-px bg-zinc-800" />
                  <span className="text-xs text-zinc-600">veya</span>
                  <div className="flex-1 h-px bg-zinc-800" />
                </div>
                <p className="text-center text-zinc-400">
                  Zaten hesabin var mi?{" "}
                  <Link href="/login" className="text-amber-400 hover:text-amber-300 transition-colors">
                    Giris yap
                  </Link>
                </p>
              </>
            )}
          </div>
        </div>

        {/* Back to home */}
        <div className="mt-8 text-center">
          <Link href="/" className="text-sm text-zinc-500 hover:text-zinc-400 transition-colors">
            Ana sayfaya don
          </Link>
        </div>
      </div>
    </div>
  );
}
