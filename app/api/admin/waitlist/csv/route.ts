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

    // CSV header
    const csv = [
      "Email,Mode,Timestamp,IP,UserAgent",
      ...entries.map(
        (e) =>
          `"${e.email}","${e.mode}","${e.timestamp}","${e.ip || ""}","${
            e.userAgent || ""
          }"`
      ),
    ].join("\n");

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
