export default function TermsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-12 text-sm leading-relaxed text-[#F8FAFC]">
      <h1 className="text-2xl font-bold">Terms of Service — KeepAlive</h1>
      <p className="mt-2 text-[#CBD5E1]">Last updated: December 2026</p>
      <section className="mt-6 space-y-4 text-[#CBD5E1]">
        <p>
          KeepAlive pings URLs you submit to keep free-tier services awake. Only monitor
          services you own or have permission to monitor.
        </p>
        <p>
          The service is provided as-is, without warranty. Ping frequency depends on the
          hosting plan (Vercel Cron limits apply on free plans). Abuse may result in removal.
        </p>
        <p>Contact: asp7276@gmail.com</p>
      </section>
    </main>
  );
}
