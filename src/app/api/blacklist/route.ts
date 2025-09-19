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

  const dir = path.join(process.cwd(), "uploads", "blacklist");
  await fs.mkdir(dir, { recursive: true });
  const filename = `${Date.now()}_${licensePlate.replace(/\s+/g, "_")}.jpg`;
  const filepath = path.join(dir, filename);
  await fs.writeFile(filepath, buffer);

  const dbPath = path.join(dir, "blacklist.json");
  let existing: Array<{ licensePlate: string; filename: string; timestamp: number }> = [];
  try {
    const raw = await fs.readFile(dbPath, "utf8");
    existing = JSON.parse(raw);
  } catch {}
  const item = { 
    licensePlate, 
    filename, 
    timestamp: Date.now() 
  };
  existing.push(item);
  await fs.writeFile(dbPath, JSON.stringify(existing, null, 2));

  // In a real app, you would also notify an external server here.

  return NextResponse.json({ ok: true, item });
}


