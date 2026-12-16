import { NextResponse } from "next/server";
import { ensureSeeded } from "@/db/seed";
import { getBuilderData } from "@/lib/constructor";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  const data = await getBuilderData(false);
  return NextResponse.json(data);
}
