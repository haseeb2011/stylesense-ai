import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, signSessionToken, verifyPassword } from "@/lib/server/auth";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      userId?: string;
      email?: string;
      name?: string;
      password?: string;
      passwordHash?: string;
      passwordSalt?: string;
    };

    const email = body.email?.trim().toLowerCase();
    const password = body.password || "";

    if (!email || !password || !body.passwordHash || !body.passwordSalt || !body.userId || !body.name) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const valid = verifyPassword(password, body.passwordHash, body.passwordSalt);
    if (!valid) {
      return NextResponse.json({ error: "Incorrect password. Please check and try again." }, { status: 401 });
    }

    const token = signSessionToken({
      userId: body.userId,
      email,
      name: body.name,
    });

    const res = NextResponse.json({ ok: true, userId: body.userId, email, name: body.name });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Login verification failed." }, { status: 500 });
  }
}
