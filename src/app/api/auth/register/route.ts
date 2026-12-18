import { NextResponse } from "next/server";
import { hashPassword, SESSION_COOKIE_NAME, signSessionToken } from "@/lib/server/auth";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      userId?: string;
      email?: string;
      name?: string;
      password?: string;
    };

    const email = body.email?.trim().toLowerCase();
    const name = body.name?.trim();
    const password = body.password;
    const userId = body.userId?.trim() || crypto.randomUUID();

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    if (!name || name.length < 2) {
      return NextResponse.json({ error: "Please enter your name (at least 2 characters)." }, { status: 400 });
    }
    if (!password || password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    }

    const { hash, salt } = hashPassword(password);
    const token = signSessionToken({ userId, email, name });

    const res = NextResponse.json({
      userId,
      email,
      name,
      passwordHash: hash,
      passwordSalt: salt,
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });

    return res;
  } catch {
    return NextResponse.json({ error: "Unable to complete registration." }, { status: 500 });
  }
}
