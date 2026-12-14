"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { LogIn, Loader2 } from "lucide-react";

export default function SignInButton({ compact = false }: { compact?: boolean }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => {
        setBusy(true);
        void signIn("google", { callbackUrl: "/dashboard" });
      }}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-black transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-wait disabled:opacity-70 ${
        compact ? "px-4 py-2 text-sm" : "px-5 py-3 text-sm"
      }`}
    >
      {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <LogIn size={16} aria-hidden />}
      {busy ? "Redirecting…" : "Continue with Google"}
    </button>
  );
}
