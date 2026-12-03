import { NextResponse } from "next/server";
import { getIpLocation } from "@/lib/amap";

export const dynamic = "force-dynamic";

export async function GET() {
  const loc = await getIpLocation();
  return NextResponse.json({ location: loc });
}
