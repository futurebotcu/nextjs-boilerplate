import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const WAITLIST_FILE = path.join(process.cwd(), "waitlist.jsonl");

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, mode } = body;

    // Validate email
    if (!email || typeof email !== "string") {
      return NextResponse.json(
        { error: "E-posta adresi gerekli" },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Geçerli bir e-posta adresi girin" },
        { status: 400 }
      );
    }

    // Validate mode
    const validModes = ["dating", "bff", "social"];
    if (!mode || !validModes.includes(mode)) {
      return NextResponse.json(
        { error: "Geçersiz mod. dating, bff veya social olmalı" },
        { status: 400 }
      );
    }

    // Create entry
    const entry = {
      email: email.toLowerCase().trim(),
      mode,
      timestamp: new Date().toISOString(),
    };

    // Append to file
    const line = JSON.stringify(entry) + "\n";
    await fs.appendFile(WAITLIST_FILE, line, "utf8");

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Waitlist error:", error);
    return NextResponse.json(
      { error: "Sunucu hatası" },
      { status: 500 }
    );
  }
}
