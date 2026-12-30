import { NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  const { password, name } = await req.json().catch(() => ({ password: "", name: "" }));

  const expected = process.env.APP_PASSWORD;
  if (!expected) {
    return NextResponse.json({ error: "Server not configured" }, { status: 500 });
  }
  if (typeof password !== "string" || password !== expected) {
    return NextResponse.json({ error: "Wrong password" }, { status: 401 });
  }
  const clean = typeof name === "string" ? name.trim().slice(0, 24) : "";
  if (!clean) {
    return NextResponse.json({ error: "Enter a display name" }, { status: 400 });
  }

  await setSessionCookie(clean);
  return NextResponse.json({ ok: true });
}
