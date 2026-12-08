import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { hashPassword } from "@/lib/auth/password";
import { getDb } from "@/lib/db/pool";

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
  const token = "token" in body && typeof body.token === "string" ? body.token : "";
  const password = "password" in body && typeof body.password === "string" ? body.password : "";

  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return NextResponse.json({ error: "This password reset link is invalid or has expired." }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: "Your password must be at least six characters." }, { status: 400 });
  }

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const connection = await getDb().getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<(RowDataPacket & { user_id: string })[]>(
      "SELECT user_id FROM password_reset_tokens WHERE token_hash = ? AND expires_at > CURRENT_TIMESTAMP FOR UPDATE",
      [tokenHash]
    );
    if (!rows.length) {
      await connection.rollback();
      return NextResponse.json({ error: "This password reset link is invalid or has expired." }, { status: 400 });
    }

    const passwordHash = await hashPassword(password);
    await connection.execute("UPDATE users SET password_hash = ? WHERE id = ?", [passwordHash, rows[0].user_id]);
    await connection.execute("DELETE FROM password_reset_tokens WHERE token_hash = ?", [tokenHash]);
    await connection.commit();
    return NextResponse.json({ message: "Your password has been updated." });
  } catch (error) {
    await connection.rollback();
    console.error("Password reset failed:", error);
    return NextResponse.json({ error: "Unable to reset your password right now." }, { status: 500 });
  } finally {
    connection.release();
  }
}
