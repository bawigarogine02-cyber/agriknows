"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Leaf, LockKeyhole } from "lucide-react";
import PageContainer from "@/components/layout/PageContainer";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Unable to reset your password.");
        return;
      }
      setMessage(data.message);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PageContainer className="!min-h-0 bg-[#FDFDFB]">
      <section className="mx-auto max-w-lg py-10 md:py-16">
        <div className="rounded-2xl bg-white p-6 shadow-[0_20px_70px_rgba(45,90,39,0.12)] ring-1 ring-[#E2E8E1] sm:p-10">
          <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-xl bg-[#2D5A27] text-white">
            <Leaf className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#8B4513]">Account recovery</p>
          <h1 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-[#1A201A]">Choose a new password</h1>

          {!token ? (
            <p role="alert" className="mt-5 rounded-lg border border-[#e8b9a5] bg-[#fff5ef] px-4 py-3 text-sm text-[#9a3c20]">
              This reset link is invalid. Request a new one to continue.
            </p>
          ) : (
            <>
              {error && <p role="alert" className="mt-5 rounded-lg border border-[#e8b9a5] bg-[#fff5ef] px-4 py-3 text-sm text-[#9a3c20]">{error}</p>}
              {message ? (
                <div role="status" className="mt-5 rounded-lg border border-[#c8ddc1] bg-[#f2f8ef] px-4 py-3 text-sm text-[#2D5A27]">
                  {message} <Link href="/login" className="font-bold underline">Log in</Link>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                  <div>
                    <label htmlFor="password" className="mb-2 block text-sm font-semibold text-[#1A201A]">New password</label>
                    <div className="relative">
                      <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8578]" aria-hidden="true" />
                      <input
                        id="password"
                        type="password"
                        autoComplete="new-password"
                        minLength={6}
                        required
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        className="h-12 w-full rounded-lg border border-[#E2E8E1] bg-white pl-11 pr-4 text-sm outline-none transition focus:border-[#2D5A27] focus:ring-2 focus:ring-[#2D5A27]/15"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="confirm-password" className="mb-2 block text-sm font-semibold text-[#1A201A]">Confirm new password</label>
                    <input
                      id="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      minLength={6}
                      required
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      className="h-12 w-full rounded-lg border border-[#E2E8E1] bg-white px-4 text-sm outline-none transition focus:border-[#2D5A27] focus:ring-2 focus:ring-[#2D5A27]/15"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="h-12 w-full rounded-lg bg-[#2D5A27] px-6 text-sm font-bold text-white transition hover:bg-[#1E3D1A] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmitting ? "Updating..." : "Reset password"}
                  </button>
                </form>
              )}
            </>
          )}

          <Link href="/forgot-password" className="mt-7 inline-block text-sm font-semibold text-[#2D5A27] hover:underline">
            Request another reset link
          </Link>
        </div>
      </section>
    </PageContainer>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-[#FDFDFB]"><div className="h-8 w-8 animate-spin rounded-full border-4 border-[#2D5A27] border-t-transparent" /></div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
