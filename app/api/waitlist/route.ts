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

/**
 * IP adresini header'lardan güvenilir sırayla alır
 * @param request - NextRequest
 * @returns IP adresi veya "unknown"
 */
function getClientIp(request: NextRequest): string {
  // Öncelik sırası: x-forwarded-for, x-vercel-forwarded-for, cf-connecting-ip, x-real-ip
  const xForwardedFor = request.headers.get("x-forwarded-for");
  if (xForwardedFor) {
    return xForwardedFor.split(",")[0].trim();
  }

  const xVercelForwardedFor = request.headers.get("x-vercel-forwarded-for");
  if (xVercelForwardedFor) {
    return xVercelForwardedFor.split(",")[0].trim();
  }

  const cfConnectingIp = request.headers.get("cf-connecting-ip");
  if (cfConnectingIp) {
    return cfConnectingIp.trim();
  }

  const xRealIp = request.headers.get("x-real-ip");
  if (xRealIp) {
    return xRealIp.trim();
  }

  return "unknown";
}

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
  const isDev = process.env.NODE_ENV === "development";

  // DEV modda request headers logla
  if (isDev) {
    console.log("[DEV] Request headers:", {
      "content-type": request.headers.get("content-type"),
      "content-length": request.headers.get("content-length"),
      "user-agent": request.headers.get("user-agent"),
    });
  }

  // Content-Type güvenlik kontrolü
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    return NextResponse.json(
      { error: "Content-Type application/json olmalı" },
      { status: 400 }
    );
  }

  // IP al
  const ip = getClientIp(request);
  const userAgent = request.headers.get("user-agent") || "unknown";

  // Rate limit key: IP bilinmiyorsa user-agent bazlı key kullan
  const rateLimitKey = ip !== "unknown" ? ip : `unknown:${userAgent.slice(0, 120)}`;

  // Rate limit kontrolü
  if (!checkRateLimit(rateLimitKey)) {
    return NextResponse.json(
      { error: "Çok fazla istek. Lütfen biraz bekleyin." },
      { status: 429 }
    );
  }

  // Robust JSON parsing: request.text() kullan, sonra JSON.parse()
  let raw: string;
  try {
    raw = await request.text();
  } catch (err: any) {
    return NextResponse.json(
      {
        error: "Body okunamadı",
        ...(isDev && { detail: err?.message || String(err) }),
      },
      { status: 400 }
    );
  }

  // BOM (Byte Order Mark) temizle (encoding sorunları için)
  raw = raw.replace(/^\uFEFF/, "");

  // Boş body kontrolü
  if (!raw || raw.trim() === "") {
    return NextResponse.json({ error: "Body boş" }, { status: 400 });
  }

  // x-debug header varsa debug bilgisi döndür
  const xDebug = request.headers.get("x-debug") === "1";

  let body: any;
  try {
    body = JSON.parse(raw);
  } catch (err: any) {
    if (isDev || xDebug) {
      console.error("[DEBUG] JSON parse failed:", err.message);
      console.error("[DEBUG] Raw body preview:", raw.slice(0, 200));
      console.error("[DEBUG] Raw body length:", raw.length);
      console.error("[DEBUG] First 10 char codes:", raw.slice(0, 10).split("").map((c) => c.charCodeAt(0)));
    }
    return NextResponse.json(
      {
        error: "Geçersiz JSON",
        ...((isDev || xDebug) && {
          detail: err?.message || String(err),
          rawPreview: raw.slice(0, 200),
          rawLength: raw.length,
          firstCharCodes: raw.slice(0, 10).split("").map((c) => c.charCodeAt(0)),
        }),
      },
      { status: 400 }
    );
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
    return NextResponse.json(
      {
        error: "Sunucu hatası",
        ...(isDev && { detail: error?.message || String(error) }),
      },
      { status: 500 }
    );
  }
}
