"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Leaf, Mail } from "lucide-react";
import PageContainer from "@/components/layout/PageContainer";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Unable to request a password reset.");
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
          <h1 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-[#1A201A]">Forgot your password?</h1>
          <p className="mt-3 text-sm leading-6 text-[#5C635A]">
            Enter your account email and we&apos;ll send a link to reset your password.
          </p>

          {error && <p role="alert" className="mt-5 rounded-lg border border-[#e8b9a5] bg-[#fff5ef] px-4 py-3 text-sm text-[#9a3c20]">{error}</p>}
          {message && <p role="status" className="mt-5 rounded-lg border border-[#c8ddc1] bg-[#f2f8ef] px-4 py-3 text-sm text-[#2D5A27]">{message}</p>}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-semibold text-[#1A201A]">Email address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8578]" aria-hidden="true" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="h-12 w-full rounded-lg border border-[#E2E8E1] bg-white pl-11 pr-4 text-sm outline-none transition focus:border-[#2D5A27] focus:ring-2 focus:ring-[#2D5A27]/15"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-12 w-full rounded-lg bg-[#2D5A27] px-6 text-sm font-bold text-white transition hover:bg-[#1E3D1A] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Sending..." : "Send reset link"}
            </button>
          </form>

          <Link href="/login" className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[#2D5A27] hover:underline">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to login
          </Link>
        </div>
      </section>
    </PageContainer>
  );
}
