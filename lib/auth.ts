import GoogleProvider from "next-auth/providers/google";
import { getServerSession } from "next-auth";
import type { NextAuthOptions, Session } from "next-auth";

if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
  console.warn(
    "[auth] GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET missing — Google login will fail until set."
  );
}

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
  ],
  session: { strategy: "jwt" },
  pages: {
    signIn: "/",
    error: "/",
  },
  callbacks: {
    async session({ session, token }) {
      if (session.user && token.email) {
        session.user.email = token.email as string;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};

export function missingAuthEnv(): string[] {
  const missing: string[] = [];
  if (!process.env.GOOGLE_CLIENT_ID) missing.push("GOOGLE_CLIENT_ID");
  if (!process.env.GOOGLE_CLIENT_SECRET) missing.push("GOOGLE_CLIENT_SECRET");
  if (!process.env.NEXTAUTH_SECRET) missing.push("NEXTAUTH_SECRET");
  if (!process.env.NEXTAUTH_URL) missing.push("NEXTAUTH_URL");
  return missing;
}

export type SessionResult =
  | { session: Session | null; configError: null }
  | { session: null; configError: string };

/**
 * getServerSession throws (500s the page) when the server is misconfigured
 * (e.g. NEXTAUTH_SECRET missing in production). This wrapper converts that
 * into a renderable error so the UI can tell the deployer exactly what's wrong.
 */
export async function getSessionSafe(): Promise<SessionResult> {
  try {
    const session = await getServerSession(authOptions);
    return { session, configError: null };
  } catch {
    const missing = missingAuthEnv();
    return {
      session: null,
      configError:
        missing.length > 0
          ? `Auth is not configured on the server. Missing env var(s): ${missing.join(", ")}. Add them in Vercel → Settings → Environment Variables (Production) and Redeploy.`
          : "Auth failed to initialize on the server. Check the deployment logs.",
    };
  }
}
