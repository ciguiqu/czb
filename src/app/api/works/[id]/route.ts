import { NextResponse } from "next/server";
import { getSessionEmail } from "@/lib/auth";
import { deleteWork, getWork } from "@/lib/db";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const email = await getSessionEmail();
  if (!email) return NextResponse.json({ ok: false }, { status: 401 });
  const { id } = await params;
  deleteWork(Number(id), email);
  return NextResponse.json({ ok: true });
}
