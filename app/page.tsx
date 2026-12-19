import Link from "next/link";
import { getSessionSteamId } from "@/lib/session";
import { defaultYear } from "@/lib/yearInReview";

export default async function Home({ searchParams }: { searchParams: Promise<{ auth?: string; lookup?: string }> }) {
  const sp = await searchParams;
  const existing = await getSessionSteamId();
  const year = defaultYear();

  return (
    <main className="relative mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-6 py-16">
      <div className="flex gap-1.5" aria-hidden>
        {["#2a2cff", "#d7ff3a", "#ff5a1f", "#ff9ee2", "#6b36ff"].map((c) => (
          <span key={c} className="h-3 w-10 rounded-full" style={{ background: c }} />
        ))}
      </div>

      <h1 className="mt-8 text-6xl font-black uppercase leading-[0.85] tracking-tight sm:text-7xl" style={{ fontFamily: "var(--font-archivo)", fontStretch: "120%" }}>
        Your {year}
        <br />
        on Steam.
      </h1>
      <p className="mt-5 max-w-md text-white/70">
        Exact hours from your Steam Replay, turned into story cards you can actually post. You choose which games
        count.
      </p>

      <div className="mt-9 flex flex-wrap items-center gap-3">
        {existing ? (
          <Link href={`/wrapped/${existing}`} className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-black">
            Open my Wrapped
          </Link>
        ) : (
          <a href="/api/auth/steam" className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-black">
            Sign in through Steam
          </a>
        )}
        {existing && (
          <Link href={`/u/${existing}`} className="rounded-full border border-white/15 px-6 py-3 text-sm text-white/80">
            Recent activity card
          </Link>
        )}
      </div>

      <form action="/go" className="mt-6 flex max-w-md gap-2">
        <input
          name="q"
          required
          placeholder="…or paste a Steam profile link or ID"
          className="min-w-0 flex-1 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm outline-none focus:border-white/40"
        />
        <button className="rounded-full border border-white/15 px-4 text-sm text-white/80 hover:border-white/40">Go</button>
      </form>

      {sp.auth === "failed" && <p className="mt-4 text-sm text-red-300">Steam sign-in couldn&apos;t be verified. Please try again.</p>}
      {sp.lookup === "failed" && <p className="mt-4 text-sm text-red-300">Couldn&apos;t find that Steam profile.</p>}

      <p className="mt-16 text-xs text-white/40">
        Not affiliated with Valve or Spotify. Sign-in goes through Steam itself; we never see your password and only
        store your SteamID in a cookie.{" "}
        <Link href="/troubleshoot" className="underline underline-offset-2 hover:text-white/70">
          Troubleshoot
        </Link>
      </p>

      <p className="mt-4 text-xs text-white/50">
        created with{" "}
        <span className="text-accent-pink" aria-label="love">
          ♥
        </span>{" "}
        by{" "}
        <a
          href="https://github.com/damnitsagoy"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-white/80 underline-offset-2 hover:text-white hover:underline"
        >
          @damnitsagoy
        </a>
      </p>
    </main>
  );
}
