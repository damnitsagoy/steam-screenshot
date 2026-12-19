import { notFound } from "next/navigation";
import Link from "next/link";
import TerminalCard, { type CardGame } from "@/components/TerminalCard";
import DownloadButton from "@/components/DownloadButton";
import RangeToggle from "@/components/RangeToggle";
import ScaleToFit from "@/components/ScaleToFit";
import { getPlayerSummary, getRangeStats, getStoreItems, hasApiKey, legacyArt, type Range } from "@/lib/steam";

type Params = { steamid: string };
type Search = { range?: string };

function parseRange(raw: string | undefined): Range {
  if (raw === "7d" || raw === "2w" || raw === "1m" || raw === "all") return raw;
  return "2w";
}

export default async function UserPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<Search>;
}) {
  const { steamid } = await params;
  const range = parseRange((await searchParams).range);
  if (!/^\d{17}$/.test(steamid)) notFound();
  if (!hasApiKey()) {
    return <p className="p-10 text-center text-white/70">The recent-activity card needs STEAM_API_KEY on the server.</p>;
  }

  const [player, stats] = await Promise.all([
    getPlayerSummary(steamid),
    getRangeStats(steamid, range).catch(() => null),
  ]);
  if (!player) notFound();

  const all = stats?.games ?? [];
  // Only the top 5 are drawn; fetch art for those, not the whole library.
  const store = await getStoreItems(all.slice(0, 5).map((g) => g.appid));
  const games: CardGame[] = all.map((g) => {
    const art = store.get(g.appid)?.art ?? legacyArt(g.appid);
    return { appid: g.appid, name: g.name, minutes: g.minutes, header: art.header, hero: art.hero };
  });

  return (
    <main className="relative mx-auto flex w-full max-w-[520px] flex-col items-center px-4 py-6 sm:px-6 sm:py-10">
      <div className="mb-5 flex w-full items-center justify-between text-xs text-white/60">
        <Link href="/" className="hover:text-white">
          ← back
        </Link>
        <Link href={`/wrapped/${steamid}`} className="hover:text-white">
          year wrapped →
        </Link>
      </div>

      <div className="w-full overflow-x-auto pb-1">
        <div className="mx-auto flex w-max">
          <RangeToggle current={range} steamid={steamid} />
        </div>
      </div>

      <div className="mt-5 w-full">
        <ScaleToFit designWidth={540} designHeight={960} maxWidth={540}>
          <TerminalCard
            player={player}
            games={games}
            range={range}
            rangeLabel={stats?.label ?? ""}
            approximate={stats?.approximate ?? false}
            totalMinutes={stats?.totalMinutes ?? 0}
          />
        </ScaleToFit>
      </div>

      <div className="mt-5">
        <DownloadButton
          targetId="receipt-card"
          filename={`steam-report-${player.personaname.replace(/[^\w-]+/g, "_")}-${range}.png`}
        />
      </div>

      {stats?.approximate && games.length > 0 && (
        <p className="mt-4 max-w-sm text-center text-xs text-white/50">
          Steam only exposes 2-week and all-time playtime; 7-day and 1-month hours are estimated from last-played
          timestamps.
        </p>
      )}

      {games.length === 0 && (
        <div className="mt-6 max-w-sm text-center">
          <p className="text-sm text-white/70">
            No games found in this window. Your profile&apos;s game details may be private, or you haven&apos;t played
            anything recently.
          </p>
          <Link
            href="/troubleshoot"
            className="mt-3 inline-block text-xs text-accent-yellow underline underline-offset-2 hover:text-white"
          >
            How to fix this →
          </Link>
        </div>
      )}
      <div aria-hidden className="h-10" />
    </main>
  );
}
