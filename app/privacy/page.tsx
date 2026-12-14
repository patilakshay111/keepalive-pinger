export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-12 text-sm leading-relaxed text-[#F8FAFC]">
      <h1 className="text-2xl font-bold">Privacy Policy — KeepAlive</h1>
      <p className="mt-2 text-[#CBD5E1]">Last updated: December 2026</p>
      <section className="mt-6 space-y-4 text-[#CBD5E1]">
        <p>
          KeepAlive lets you monitor your own service URLs (e.g. Render apps) by pinging
          them on a schedule. Authentication is done with Google OAuth.
        </p>
        <h2 className="pt-2 text-base font-bold text-white">Data we collect</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Google account email, name and profile image (to identify your private dashboard).</li>
          <li>URLs and names you add for monitoring, plus ping results (status, latency, timestamps).</li>
        </ul>
        <h2 className="pt-2 text-base font-bold text-white">How we use it</h2>
        <p>
          Solely to operate the service: show your dashboard and ping your URLs every few
          minutes. We never sell data, never share it with third parties except the
          infrastructure providers (hosting, database, Google OAuth).
        </p>
        <h2 className="pt-2 text-base font-bold text-white">Contact & deletion</h2>
        <p>
          Contact asp7276@gmail.com to ask questions or request deletion of your data.
          Deleting a link in the dashboard removes it permanently.
        </p>
      </section>
    </main>
  );
}
