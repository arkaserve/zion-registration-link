import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const { username = "", password = "" } = body as { username?: string; password?: string };

  const adminUsername = process.env.ADMIN_USERNAME;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminSecret   = process.env.ADMIN_SECRET;

  if (!adminUsername || !adminPassword || !adminSecret) {
    return NextResponse.json({ message: "Server not configured." }, { status: 503 });
  }

  if (username !== adminUsername || password !== adminPassword) {
    return NextResponse.json({ message: "Invalid username or password." }, { status: 401 });
  }

  return NextResponse.json({ token: adminSecret }, { status: 200 });
}
