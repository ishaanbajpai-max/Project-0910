import { NextResponse } from "next/server";
import { getPlatformGenreTree } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const tree = getPlatformGenreTree();
    return NextResponse.json({ ok: true, ...tree });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}
