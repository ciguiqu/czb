import { NextResponse } from "next/server";
import { getSessionEmail } from "@/lib/auth";
import { getWork } from "@/lib/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const email = await getSessionEmail();
  if (!email) return NextResponse.json({ ok: false }, { status: 401 });
  const { id } = await params;
  const w = getWork(Number(id), email);
  if (!w || !w.file_data) return NextResponse.json({ ok: false }, { status: 404 });
  return new NextResponse(new Uint8Array(w.file_data as Uint8Array), {
    headers: {
      "Content-Type": w.mime_type || "application/octet-stream",
      "Content-Disposition": `attachment; filename="${encodeURIComponent(w.file_name || "download")}"`,
    },
  });
}
