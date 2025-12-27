import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

// Node.js runtime zorunlu (fs için)
export const runtime = "nodejs";

const WAITLIST_FILE = path.join(process.cwd(), "data", "waitlist.jsonl");

// Rate limiting: memory-based (MVP)
// Production'da Redis/KV store kullan
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_MAX = 30; // max requests
const RATE_LIMIT_WINDOW = 10 * 60 * 1000; // 10 dakika (ms)

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record || now > record.resetTime) {
    // Yeni window başlat
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return true;
  }

  if (record.count >= RATE_LIMIT_MAX) {
    return false; // limit aşıldı
  }

  record.count++;
  return true;
}

export async function POST(request: NextRequest) {
  // Content-Type güvenlik kontrolü
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    return NextResponse.json(
      { error: "Content-Type application/json olmalı" },
      { status: 400 }
    );
  }

  // IP al (Vercel/proxy arkasında x-forwarded-for kullan)
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  // Rate limit kontrolü
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: "Çok fazla istek. Lütfen biraz bekleyin." },
      { status: 429 }
    );
  }

  let body: any;

  // JSON parse güvenli
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Geçersiz JSON" }, { status: 400 });
  }

  try {
    const { email, mode } = body ?? {};

    // Email validasyonu
    if (!email || typeof email !== "string") {
      return NextResponse.json({ error: "E-posta adresi gerekli" }, { status: 400 });
    }

    const emailNorm = email.toLowerCase().trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailNorm)) {
      return NextResponse.json({ error: "Geçerli bir e-posta adresi girin" }, { status: 400 });
    }

    // Mode validasyonu
    const validModes = ["dating", "bff", "social"];
    if (!mode || !validModes.includes(mode)) {
      return NextResponse.json(
        { error: "Geçersiz mod. dating, bff veya social olmalı" },
        { status: 400 }
      );
    }

    // data klasörünü garanti et
    await fs.mkdir(path.dirname(WAITLIST_FILE), { recursive: true });

    // Duplicate kontrolü (MVP: dosyayı oku)
    // Production'da DB kullan
    let isDuplicate = false;
    try {
      const fileContent = await fs.readFile(WAITLIST_FILE, "utf8");
      const lines = fileContent.split("\n").filter((line) => line.trim());

      for (const line of lines) {
        try {
          const entry = JSON.parse(line);
          if (entry.email === emailNorm && entry.mode === mode) {
            isDuplicate = true;
            break;
          }
        } catch {
          // Bozuk satırı atla
        }
      }
    } catch (err: any) {
      // Dosya yoksa devam et (ilk entry)
      if (err.code !== "ENOENT") {
        throw err;
      }
    }

    // Duplicate ise yeni entry ekleme
    if (isDuplicate) {
      return NextResponse.json(
        { ok: true, duplicate: true },
        { status: 200 }
      );
    }

    // Entry oluştur (IP + userAgent ekle)
    const userAgent = request.headers.get("user-agent") || "unknown";
    const entry = {
      email: emailNorm,
      mode,
      timestamp: new Date().toISOString(),
      ip,
      userAgent,
    };
    await fs.appendFile(WAITLIST_FILE, JSON.stringify(entry) + "\n", "utf8");

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error: any) {
    console.error("Waitlist error:", error);

    // Dev ortamında detaylı hata döndür
    const isDev = process.env.NODE_ENV === "development";
    return NextResponse.json(
      {
        error: "Sunucu hatası",
        ...(isDev && { detail: error?.message || String(error) }),
      },
      { status: 500 }
    );
  }
}
