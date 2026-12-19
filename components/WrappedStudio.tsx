"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import ScaleToFit from "./ScaleToFit";
import { CARDS } from "./cards";
import { CARD_H, CARD_W } from "./cards/kit";
import { PALETTES } from "./cards/theme";
import { REGIONS } from "@/lib/currency";
import { canShareFiles, captureCard, downloadBlob, shareFiles, zipFiles } from "@/lib/capture";
import {
  EMPTY_EDITS,
  MONTH_NAMES,
  availablePeriods,
  decodeEdits,
  derive,
  encodeEdits,
  fmtHours,
  type Edits,
  type PaletteKey,
  type WrappedBase,
  type WrappedGame,
} from "@/lib/wrapped";

type Props = { base: WrappedBase; years: number[] };

export default function WrappedStudio({ base, years }: Props) {
  const storageKey = `wrapped:${base.steamid}:${base.year}`;
  const [edits, setEdits] = useState<Edits>(EMPTY_EDITS);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<"cards" | "games">("cards");

  // Restore: link hash first (shared state), then this browser's last edit.
  useEffect(() => {
    const fromHash = location.hash.startsWith("#e=") ? decodeEdits(location.hash.slice(3)) : null;
    let restored = fromHash;
    if (!restored) {
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) restored = decodeEdits(raw);
      } catch {}
    }
    if (restored) setEdits(restored);
    setReady(true);
  }, [storageKey]);

  // Persist (debounced) to localStorage and the URL hash.
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      const isEmpty = JSON.stringify(edits) === JSON.stringify(EMPTY_EDITS);
      const enc = encodeEdits(edits);
      try {
        if (isEmpty) localStorage.removeItem(storageKey);
        else localStorage.setItem(storageKey, enc);
      } catch {}
      const url = location.pathname + location.search + (isEmpty ? "" : `#e=${enc}`);
      history.replaceState(history.state, "", url);
    }, 350);
    return () => clearTimeout(t);
  }, [edits, ready, storageKey]);

  // Typing in an hours box shouldn't re-render nine cards per keystroke.
  const deferred = useDeferredValue(edits);
  const view = useMemo(() => derive(base, deferred), [base, deferred]);
  const cards = useMemo(() => CARDS.filter((c) => c.available(view)), [view]);

  const keptCount = view.games.length;
  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-4 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          {base.player.avatar && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={base.player.avatar} alt="" crossOrigin="anonymous" className="h-9 w-9 rounded-full" />
          )}
          <div>
            <div className="text-sm font-semibold">{view.name}</div>
            <div className="text-xs text-white/50">
              {base.source === "replay" ? `Steam Replay data, ${view.period.window}` : `Library data, ${base.windowLabel}`}
            </div>
          </div>
        </div>
        <a href="/api/auth/logout" className="px-2 py-1.5 text-xs text-white/40 hover:text-white">
          log out
        </a>
      </header>

      {base.source === "library" && (
        <p className="mt-4 rounded-lg border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
          Your Steam Replay for {base.year} isn&apos;t public, so these are games from your library you launched in{" "}
          {base.year}, with <b>lifetime</b> hours as a placeholder. Type your real {base.year} hours per game, or make your
          Replay public on Steam (Replay page → share settings) for exact numbers.
        </p>
      )}

      <PeriodPicker base={base} years={years} current={view.period.key} onPick={(period) => setEdits((e) => ({ ...e, period: period === "year" ? undefined : period }))} />

      <div className="mt-4 flex gap-2 lg:hidden">
        {(["cards", "games"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 rounded-full py-2 text-sm font-medium ${tab === t ? "bg-white text-black" : "bg-white/5 text-white/70"}`}
          >
            {t === "cards" ? `Cards (${cards.length})` : `Games (${keptCount})`}
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[400px_minmax(0,1fr)]">
        <aside className={`${tab === "games" ? "block" : "hidden"} min-w-0 lg:block`}>
          <Editor base={base} edits={edits} setEdits={setEdits} keptCount={keptCount} />
        </aside>
        <section className={`${tab === "cards" ? "block" : "hidden"} min-w-0 lg:block`}>
          {ready ? (
            <Gallery cards={cards} view={view} seed={base.steamid} />
          ) : (
            <div className="py-20 text-center text-sm text-white/40">Loading your year…</div>
          )}
        </section>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Period picker                                                       */
/* ------------------------------------------------------------------ */

function PeriodPicker({
  base,
  years,
  current,
  onPick,
}: {
  base: WrappedBase;
  years: number[];
  current: string;
  onPick: (key: string) => void;
}) {
  const periods = useMemo(() => availablePeriods(base), [base]);
  const monthly = periods.length > 1; // library data has no monthly split
  const kind = current.startsWith("m") ? "month" : current.startsWith("q") ? "quarter" : "year";
  const options = periods.filter((p) => p.key.startsWith(kind === "month" ? "m" : "q"));
  const firstWithData = (prefix: string) => periods.find((p) => p.key.startsWith(prefix) && p.hasData)?.key ?? "year";

  const changeYear = (y: string) => {
    // Another year is another Steam request; reload with it, keep the region.
    const url = new URL(location.href);
    url.searchParams.set("year", y);
    url.searchParams.set("cc", base.region);
    url.hash = "";
    location.assign(url.toString());
  };

  return (
    <div className="mt-4 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end">
      <Field label="Year">
        <Select value={String(base.year)} onChange={changeYear}>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Timeframe">
        <Select
          value={kind}
          disabled={!monthly}
          onChange={(k) => onPick(k === "year" ? "year" : firstWithData(k === "month" ? "m" : "q"))}
        >
          <option value="year">Full year</option>
          <option value="quarter">Quarter</option>
          <option value="month">Month</option>
        </Select>
      </Field>
      {kind !== "year" && (
        <Field label={kind === "month" ? "Month" : "Quarter"}>
          <Select value={current} onChange={onPick}>
            {options.map((p) => (
              <option key={p.key} value={p.key} disabled={!p.hasData}>
                {kind === "month" ? MONTH_NAMES[Number(p.key.slice(1)) - 1] : `${p.short} (${QUARTER_MONTHS[Number(p.key.slice(1)) - 1]})`}
                {p.hasData ? "" : " (nothing played)"}
              </option>
            ))}
          </Select>
        </Field>
      )}
      {!monthly && (
        <p className="col-span-2 text-xs text-white/40 sm:pb-2">Month and quarter recaps need a public Steam Replay.</p>
      )}
    </div>
  );
}

const QUARTER_MONTHS = ["Jan–Mar", "Apr–Jun", "Jul–Sep", "Oct–Dec"];

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0 sm:w-48">
      <span className="mb-1 block text-xs text-white/50">{label}</span>
      {children}
    </label>
  );
}

function Select({
  value,
  onChange,
  disabled,
  children,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none rounded-lg border border-white/10 bg-white/5 py-2 pl-3 pr-9 text-sm text-white outline-none hover:border-white/25 focus:border-white/40 disabled:opacity-40 [&>option]:bg-neutral-900"
      >
        {children}
      </select>
      <svg
        aria-hidden
        viewBox="0 0 12 12"
        className="pointer-events-none absolute right-3 top-1/2 h-3 w-3 -translate-y-1/2 text-white/60"
      >
        <path d="M2 4.5 6 8.5 10 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Editor                                                              */
/* ------------------------------------------------------------------ */

function Editor({
  base,
  edits,
  setEdits,
  keptCount,
}: {
  base: WrappedBase;
  edits: Edits;
  setEdits: React.Dispatch<React.SetStateAction<Edits>>;
  keptCount: number;
}) {
  const [query, setQuery] = useState("");
  const [newName, setNewName] = useState("");
  const [newHours, setNewHours] = useState("");
  const hidden = useMemo(() => new Set(edits.hidden), [edits.hidden]);

  const baseHours = useCallback(
    (g: WrappedGame) => (g.seconds !== null ? g.seconds / 3600 : (g.lifetimeMinutes ?? 0) / 60),
    []
  );
  const sorted = useMemo(() => [...base.games].sort((a, b) => baseHours(b) - baseHours(a)), [base.games, baseHours]);
  const q = query.trim().toLowerCase();
  const list = q ? sorted.filter((g) => g.name.toLowerCase().includes(q)) : sorted;

  const toggle = (id: number) =>
    setEdits((e) => ({ ...e, hidden: e.hidden.includes(id) ? e.hidden.filter((x) => x !== id) : [...e.hidden, id] }));
  const setHours = (id: number, raw: string) =>
    setEdits((e) => {
      const hours = { ...e.hours };
      const n = Number(raw.replace(",", "."));
      if (raw.trim() === "" || !Number.isFinite(n) || n < 0) delete hours[String(id)];
      else hours[String(id)] = Math.min(n, 8784);
      return { ...e, hours };
    });

  const addCustom = () => {
    const name = newName.trim();
    const hours = Number(newHours.replace(",", "."));
    if (!name || !Number.isFinite(hours) || hours <= 0) return;
    setEdits((e) => {
      const id = -1 - e.custom.reduce((m, c) => Math.max(m, -c.id), 0);
      return { ...e, custom: [...e.custom, { id, name: name.slice(0, 60), hours: Math.min(hours, 8784) }] };
    });
    setNewName("");
    setNewHours("");
  };

  return (
    <div className="space-y-5 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto lg:pr-1">
      <Panel title="On the cards">
        <label className="block text-xs text-white/50">Display name</label>
        <input
          value={edits.name ?? ""}
          placeholder={base.player.name}
          maxLength={40}
          onChange={(e) => setEdits((x) => ({ ...x, name: e.target.value || undefined }))}
          className="mt-1 w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-white/30"
        />
        <div className="mt-3 text-xs text-white/50">Colours</div>
        <div className="mt-1 flex gap-2">
          {(Object.keys(PALETTES) as PaletteKey[]).map((p) => {
            const active = (edits.palette ?? "loud") === p;
            const sw = PALETTES[p].cards;
            return (
              <button
                key={p}
                onClick={() => setEdits((x) => ({ ...x, palette: p }))}
                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${active ? "border-white bg-white/10" : "border-white/10 text-white/70"}`}
              >
                <span className="flex">
                  {[sw.intro.bg, sw.hours.bg, sw.months.bg].map((c, i) => (
                    <span key={i} className="-ml-1 h-3.5 w-3.5 rounded-full ring-1 ring-black/40 first:ml-0" style={{ background: c }} />
                  ))}
                </span>
                {PALETTES[p].label}
              </button>
            );
          })}
        </div>
        <div className="mt-3 text-xs text-white/50">Prices in</div>
        <div className="mt-1">
          <Select
            value={base.region}
            onChange={(cc) => {
              // Prices come from the server, so reload in the new region; the
              // hash keeps the edits.
              const url = new URL(location.href);
              url.searchParams.set("cc", cc);
              location.assign(url.toString());
            }}
          >
            {Object.entries(REGIONS).map(([cc, r]) => (
              <option key={cc} value={cc}>
                {r.label}
              </option>
            ))}
          </Select>
        </div>
      </Panel>

      <Panel
        title={`Games played in ${base.year}`}
        right={
          <span className="text-xs text-white/50">
            {keptCount} kept, {hidden.size} hidden
          </span>
        }
      >
        <p className="mb-3 text-xs leading-relaxed text-white/50">
          Untick anything you don&apos;t want counted (idle games, wallpaper tools, the one you&apos;re embarrassed
          about). Totals, rankings, months and your status only count what you keep. Type hours to override (hours you type are for the whole year; month and quarter recaps scale from them).
        </p>
        <div className="mb-2 flex gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search games"
            className="min-w-0 flex-1 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-sm outline-none focus:border-white/30"
          />
          <button
            onClick={() =>
              setEdits((e) => ({
                ...e,
                hidden: [...new Set([...e.hidden, ...base.games.filter((g) => baseHours(g) < 1).map((g) => g.appid)])],
              }))
            }
            className="shrink-0 rounded-md bg-white/5 px-2.5 text-xs text-white/70 hover:bg-white/10"
            title="Hide every game with less than an hour"
          >
            Hide &lt;1h
          </button>
          <button
            onClick={() => setEdits((e) => ({ ...e, hidden: [] }))}
            className="shrink-0 rounded-md bg-white/5 px-2.5 text-xs text-white/70 hover:bg-white/10"
          >
            Show all
          </button>
        </div>

        <ul className="divide-y divide-white/5">
          {list.map((g) => {
            const off = hidden.has(g.appid);
            const override = edits.hours[String(g.appid)];
            const h = baseHours(g);
            return (
              <li key={g.appid} className={`flex items-center gap-3 py-2 ${off ? "opacity-40" : ""}`}>
                <input
                  type="checkbox"
                  checked={!off}
                  onChange={() => toggle(g.appid)}
                  className="h-4 w-4 shrink-0 accent-white"
                  aria-label={`Include ${g.name}`}
                />
                {g.art ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={g.art.header}
                    alt=""
                    crossOrigin="anonymous"
                    loading="lazy"
                    className="h-[30px] w-[64px] shrink-0 rounded object-cover"
                  />
                ) : (
                  <div className="h-[30px] w-[64px] shrink-0 rounded bg-white/10" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm">{g.name}</div>
                  <div className="text-[11px] text-white/40">
                    {g.seconds !== null ? `${fmtHours(h)}h in ${base.year}` : `${fmtHours(h)}h lifetime (placeholder)`}
                    {g.newThisYear ? ", new" : ""}
                  </div>
                </div>
                <input
                  inputMode="decimal"
                  value={override ?? ""}
                  placeholder={fmtHours(h)}
                  onChange={(e) => setHours(g.appid, e.target.value)}
                  className="w-16 shrink-0 rounded-md border border-white/10 bg-white/5 px-2 py-1 text-right text-sm tabular-nums outline-none placeholder:text-white/30 focus:border-white/30"
                  aria-label={`Hours for ${g.name}`}
                />
              </li>
            );
          })}
          {edits.custom.map((c) => (
            <li key={c.id} className="flex items-center gap-3 py-2">
              <span className="w-4 text-center text-xs text-white/40">+</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm">{c.name}</div>
                <div className="text-[11px] text-white/40">added by you</div>
              </div>
              <span className="text-sm tabular-nums">{fmtHours(c.hours)}h</span>
              <button
                onClick={() => setEdits((e) => ({ ...e, custom: e.custom.filter((x) => x.id !== c.id) }))}
                className="text-xs text-white/40 hover:text-white"
              >
                remove
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-4 rounded-md border border-dashed border-white/15 p-3">
          <div className="text-xs text-white/50">Played something outside Steam? Add it.</div>
          <div className="mt-2 flex gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Game name"
              maxLength={60}
              className="min-w-0 flex-1 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-sm outline-none focus:border-white/30"
            />
            <input
              value={newHours}
              onChange={(e) => setNewHours(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addCustom()}
              placeholder="Hours"
              inputMode="decimal"
              className="w-20 rounded-md border border-white/10 bg-white/5 px-2 py-1.5 text-sm outline-none focus:border-white/30"
            />
            <button onClick={addCustom} className="rounded-md bg-white px-3 text-sm font-medium text-black">
              Add
            </button>
          </div>
        </div>

        <button
          onClick={() => confirm("Reset every change for this year?") && setEdits(EMPTY_EDITS)}
          className="mt-4 text-xs text-white/40 underline-offset-2 hover:text-white hover:underline"
        >
          Reset all changes
        </button>
      </Panel>
    </div>
  );
}

function Panel({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        {right}
      </div>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Gallery + export                                                    */
/* ------------------------------------------------------------------ */

function Gallery({ cards, view, seed }: { cards: typeof CARDS; view: ReturnType<typeof derive>; seed: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [canShare, setCanShare] = useState(false);
  const abort = useRef(false);
  // Share sheet only on touch devices; desktops get a plain download.
  useEffect(() => setCanShare(canShareFiles() && matchMedia("(pointer: coarse)").matches), []);

  if (view.games.length === 0) {
    return (
      <div className="rounded-xl border border-white/10 p-10 text-center text-sm text-white/60">
        Every game is hidden. Tick a few games back on to see your cards.
      </div>
    );
  }

  const fileName = (i: number, key: string) => `wrapped-${view.period.mark}-${String(i + 1).padStart(2, "0")}-${key}.png`;

  async function render(key: string, i: number): Promise<File> {
    const node = document.getElementById(`card-${key}`);
    if (!node) throw new Error("Card not found");
    const blob = await captureCard(node, CARD_W, CARD_H, 2);
    return new File([blob], fileName(i, key), { type: "image/png" });
  }

  async function run(label: string, job: () => Promise<void>) {
    setError(null);
    setBusy(label);
    abort.current = false;
    try {
      await job();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed");
    } finally {
      setBusy(null);
    }
  }

  const saveOne = (key: string, i: number) =>
    run(key, async () => {
      const f = await render(key, i);
      if (canShare && (await shareFiles([f], `My ${view.period.label} on Steam`))) return;
      downloadBlob(f, f.name);
    });

  const saveAll = () =>
    run("all", async () => {
      const files: File[] = [];
      for (let i = 0; i < cards.length; i++) {
        if (abort.current) return;
        files.push(await render(cards[i].key, i)); // sequential: keeps memory flat on phones
      }
      if (canShare && (await shareFiles(files, `My ${view.period.label} on Steam`))) return;
      downloadBlob(await zipFiles(files), `wrapped-${view.period.mark}.zip`);
    });

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-white/50">
          {cards.length} cards, 1080×1920 PNG, {view.estimated ? "some hours are placeholders" : "hours from Steam"}
        </div>
        <button
          onClick={saveAll}
          disabled={busy !== null}
          className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black disabled:opacity-50"
        >
          {busy === "all" ? "Rendering…" : canShare ? "Share all" : "Save all (.zip)"}
        </button>
      </div>
      {error && <p className="mb-3 text-sm text-red-300">{error}</p>}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((c, i) => (
          <figure key={c.key} className="m-0">
            <div className="overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/10">
              <ScaleToFit designWidth={CARD_W} designHeight={CARD_H}>
                <c.Component v={view} seed={seed} />
              </ScaleToFit>
            </div>
            <figcaption className="mt-2 flex items-center justify-between text-xs text-white/60">
              <span>
                {String(i + 1).padStart(2, "0")}  {c.label}
              </span>
              <button
                onClick={() => saveOne(c.key, i)}
                disabled={busy !== null}
                className="rounded-full border border-white/15 px-3 py-1 text-white/80 hover:border-white/40 disabled:opacity-40"
              >
                {busy === c.key ? "Rendering…" : canShare ? "Share" : "Save PNG"}
              </button>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
