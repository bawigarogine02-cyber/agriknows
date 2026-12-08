import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { findUserByEmail } from "@/lib/db/repository";
import { sendPasswordResetEmail } from "@/lib/email/password-reset";
import { getDb } from "@/lib/db/pool";

const genericMessage = "If an account exists for that email, a password reset link will be sent.";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a valid JSON request." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Send a valid JSON request." }, { status: 400 });
  }
  const email = "email" in body && typeof body.email === "string"
    ? body.email.trim().toLowerCase()
    : "";
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL
    || (process.env.NODE_ENV === "development" ? new URL(request.url).origin : "");
  if (!appUrl) {
    console.error("Password reset requires NEXT_PUBLIC_APP_URL to be configured.");
    return NextResponse.json({ error: "Password reset is temporarily unavailable." }, { status: 503 });
  }

  try {
    const user = await findUserByEmail(email);
    if (!user) return NextResponse.json({ message: genericMessage });

    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await getDb().execute(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
       VALUES (?, ?, DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 1 HOUR))
       ON DUPLICATE KEY UPDATE token_hash = VALUES(token_hash), expires_at = VALUES(expires_at)`,
      [user.id, tokenHash]
    );

    await sendPasswordResetEmail(user.email, user.name, token, appUrl);
    return NextResponse.json({ message: genericMessage });
  } catch (error) {
    console.error("Password reset request failed:", error);
    return NextResponse.json({ message: genericMessage });
  }
}
