import { NextRequest, NextResponse } from "next/server";
import { verifyCredentials } from "@/lib/auth/credentials";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
} from "@/lib/auth/session";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const username = typeof body?.username === "string" ? body.username : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!username || !password) {
    return NextResponse.json(
      { error: "Username dan password wajib diisi." },
      { status: 400 }
    );
  }

  let isValid: boolean;
  try {
    isValid = await verifyCredentials(username, password);
  } catch (error) {
    console.error("Login config error:", error);
    return NextResponse.json(
      { error: "Server belum dikonfigurasi dengan benar. Hubungi admin." },
      { status: 500 }
    );
  }

  if (!isValid) {
    return NextResponse.json(
      { error: "Username atau password salah." },
      { status: 401 }
    );
  }

  const token = await createSessionToken({ username });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return response;
}
