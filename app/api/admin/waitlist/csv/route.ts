import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

export const runtime = "nodejs";

interface WaitlistEntry {
  email: string;
  mode: string;
  timestamp: string;
  ip?: string;
  userAgent?: string;
}

/**
 * Properly escape CSV field values
 * - Converts null/undefined to empty string
 * - Escapes double quotes as ""
 * - Wraps result in double quotes
 */
function csvEscape(value: any): string {
  if (value === null || value === undefined) {
    return '""';
  }

  const str = String(value);
  // Escape double quotes by doubling them
  const escaped = str.replace(/"/g, '""');
  // Always wrap in quotes for safety
  return `"${escaped}"`;
}

export async function GET() {
  try {
    const filePath = path.join(process.cwd(), "data", "waitlist.jsonl");

    let entries: WaitlistEntry[] = [];
    try {
      const fileContent = await fs.readFile(filePath, "utf8");
      const lines = fileContent.split("\n").filter((line) => line.trim());

      entries = lines
        .map((line) => {
          try {
            return JSON.parse(line);
          } catch {
            return null;
          }
        })
        .filter(Boolean);
    } catch (err: any) {
      if (err.code !== "ENOENT") {
        throw err;
      }
    }

    // CSV header and rows
    const header = "Email,Mode,Timestamp,IP,UserAgent";
    const rows = entries.map((e) => {
      const ip = e.ip && e.ip !== "unknown" ? e.ip : "—";
      const userAgent = e.userAgent && e.userAgent !== "unknown" ? e.userAgent : "—";

      return [
        csvEscape(e.email),
        csvEscape(e.mode),
        csvEscape(e.timestamp),
        csvEscape(ip),
        csvEscape(userAgent),
      ].join(",");
    });

    const csv = [header, ...rows].join("\n");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="waitlist-${new Date().toISOString().split("T")[0]}.csv"`,
      },
    });
  } catch (error: any) {
    console.error("CSV export error:", error);
    return NextResponse.json(
      { error: "CSV oluşturulurken hata oluştu" },
      { status: 500 }
    );
  }
}
