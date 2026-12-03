import { NextResponse } from "next/server";
import { getSessionEmail } from "@/lib/auth";
import { getProfile, getWorks, getFavoriteWorks } from "@/lib/db";

export async function GET() {
  const email = await getSessionEmail();
  if (!email) return NextResponse.json({ user: null }, { status: 401 });
  const profile = getProfile(email);
  const all = getWorks(email);
  const fav = getFavoriteWorks(email);
  const count = (t: string) => all.filter((w) => w.work_type === t).length;
  return NextResponse.json({
    user: {
      email,
      nickname: profile.nickname || email.split("@")[0],
      hasAvatar: !!profile.avatar,
    },
    stats: {
      total: all.length,
      校园文案: count("校园文案"),
      语音转写: count("语音转写"),
      AI配音: count("AI配音"),
      生成图片: count("生成图片"),
      favorites: fav.length,
    },
  });
}
