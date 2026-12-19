import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import WrappedStudio from "@/components/WrappedStudio";
import { defaultYear, loadWrapped } from "@/lib/yearInReview";

type Params = { steamid: string };
type Search = { year?: string };

export const metadata: Metadata = { title: "Your Steam Wrapped" };

export default async function WrappedPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<Search>;
}) {
  const { steamid } = await params;
  if (!/^\d{17}$/.test(steamid)) notFound();

  const latest = defaultYear();
  const asked = Number((await searchParams).year);
  // Steam Replay started in 2022.
  const year = Number.isInteger(asked) && asked >= 2022 && asked <= latest ? asked : latest;
  const years = Array.from({ length: latest - 2022 + 1 }, (_, i) => latest - i);

  const res = await loadWrapped(steamid, year);
  if (!res.ok) {
    if (res.reason === "no-profile") notFound();
    return <PrivateNotice year={year} years={years} />;
  }
  return <WrappedStudio base={res.base} years={years} />;
}

function PrivateNotice({ year, years }: { year: number; years: number[] }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6 py-16">
      <h1 className="font-display text-3xl font-bold">No {year} data we can read</h1>
      <p className="mt-4 text-white/70">
        Steam only shares your yearly Replay when it&apos;s public. On Steam, open your Replay for {year}, and set its
        visibility to <b>Public</b>. Then reload this page.
      </p>
      <p className="mt-3 text-sm text-white/50">
        If you&apos;d rather keep it private, making your profile&apos;s game details public also works: you&apos;ll get
        the games you launched this year and can type your own hours.
      </p>
      <div className="mt-6 flex flex-wrap gap-2 text-sm">
        <a href="https://store.steampowered.com/replay" className="rounded-full bg-white px-4 py-2 font-semibold text-black">
          Open Steam Replay
        </a>
        {years
          .filter((y) => y !== year)
          .map((y) => (
            <a key={y} href={`?year=${y}`} className="rounded-full border border-white/15 px-4 py-2 text-white/80">
              Try {y}
            </a>
          ))}
        <Link href="/" className="px-4 py-2 text-white/50">
          Back
        </Link>
      </div>
    </main>
  );
}
