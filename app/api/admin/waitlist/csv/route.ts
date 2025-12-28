import { NextResponse } from "next/server";
import { getAllWaitlistEntries, WaitlistEntry } from "@/lib/db";

export const runtime = "nodejs";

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
    // Get all entries from database
    const entries = getAllWaitlistEntries();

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

    // Add UTF-8 BOM for Excel compatibility
    const csvWithBOM = "\uFEFF" + csv;

    return new NextResponse(csvWithBOM, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="waitlist.csv"',
        "Cache-Control": "no-store",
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
