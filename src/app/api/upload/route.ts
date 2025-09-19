import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const file = formData.get("file");
  const licensePlate = String(formData.get("licensePlate") || "unknown");

  if (!(file instanceof Blob)) {
    return NextResponse.json({ error: "File missing" }, { status: 400 });
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const uploadDir = path.join(process.cwd(), "uploads");
  await fs.mkdir(uploadDir, { recursive: true });
  const filename = `${Date.now()}_${licensePlate.replace(/\s+/g, "_")}.jpg`;
  const filepath = path.join(uploadDir, filename);
  await fs.writeFile(filepath, buffer);

  // naive JSON log
  const dbPath = path.join(uploadDir, "uploads.json");
  let existing: Array<{ licensePlate: string; filepath: string; createdAt: string }> = [];
  try {
    const raw = await fs.readFile(dbPath, "utf8");
    existing = JSON.parse(raw);
  } catch {}
  existing.push({ licensePlate, filepath, createdAt: new Date().toISOString() });
  await fs.writeFile(dbPath, JSON.stringify(existing, null, 2));

  return NextResponse.json({ ok: true, filepath });
}


