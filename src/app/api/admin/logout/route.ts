import { NextResponse } from "next/server";
import { requireSameOrigin } from "@/lib/http";
import { clearAdminSession } from "@/lib/session";

export async function POST(request: Request) {
  if (!requireSameOrigin(request)) {
    return NextResponse.json({ error: "Permintaan lintas situs ditolak." }, { status: 403 });
  }

  await clearAdminSession();
  return NextResponse.redirect(new URL("/admin/login", request.url), { status: 303 });
}
