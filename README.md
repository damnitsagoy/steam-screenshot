# Steam Wrapped

Your Steam year as shareable 9:16 story cards, made from **exact** playtime in
your Steam Replay. You decide which games count. Also includes the original
recent-activity card (7 days / 2 weeks / 1 month / all time).

## What's in it

**/wrapped/&lt;steamid&gt;**: the yearly Wrapped studio

- Exact per-game hours, sessions, monthly split, streaks and first launch,
  from Steam Replay's public endpoint (`ISaleFeatureService/GetUserYearInReview`).
  No API key needed. The user's Replay must be public.
- Curate the year: untick games (idle games, tools, guilty pleasures), override
  hours, add games you played outside Steam. Totals, rankings, months, genres
  and player status all recompute from what you keep.
- Edits persist in localStorage and in the URL hash (`#e=…`), so a link
  restores the exact same cards on another device.
- Any period, not just the year: pick a year (2022 onward), then the full
  year, a quarter or a single month. Month and quarter recaps use Steam's
  exact per-month split. Streaks and achievements only exist for the full year,
  so those stats are hidden in shorter recaps.
- Three palettes: Loud, Ink, Steam.
- Fallback: if the Replay is private but game details are public (and
  `STEAM_API_KEY` is set), it lists library games launched that year with
  lifetime hours as editable placeholders.

**Cards** (540×960 design, exported at 1080×1920):

| # | Card | Idea |
|---|------|------|
| 1 | Intro game | First game launched this year, as a taped-in photo print |
| 2 | Hours | Contour map where every peak is one of your games (height = hours) |
| 3 | Number one | Hero art, hours, share of year, sessions, streak |
| 4 | Month by month | Twelve ridgelines; each game keeps its own x position |
| 5 | Player status | One of six statuses, as a rubber stamp |
| 6 | Summary | Everything on one share slide |
| 7 | Trading card | Top 5 + total time on a foil-edged collectible |
| 8 | Receipt | Thermal-printer receipt of the year |
| 9 | Magazine cover | Masthead, cover star, cover lines, barcode |

No generated imagery: graphics are drawn from your data (contours,
ridgelines, barcodes) plus official store art.

**/u/&lt;steamid&gt;**: recent-activity card (needs `STEAM_API_KEY`).

## Setup

```bash
cp .env.example .env.local   # fill in values
npm install
npm run dev
```

- `SESSION_SECRET`: 32+ random characters (signs the sign-in cookie)
- `NEXT_PUBLIC_BASE_URL`: e.g. `http://localhost:3000`, must match what Steam redirects back to
- `STEAM_API_KEY`: optional for Wrapped, required for `/u` and the private-Replay fallback

## How the data works

`GetUserYearInReview` returns `playtime_stats.months[].appid[]` with exact
seconds per game per month. Summing those gives exact yearly seconds for
every game, not only the top 10 (the sums equal `total_playtime_seconds`).
Names, tags and artwork come from `IStoreBrowseService/GetItems`, which
returns the current hashed asset paths. The old
`/steam/apps/<appid>/library_600x900.jpg` URLs 404 for many newer games.
Tag names come from `IStoreService/GetTagList`. All are cached with
`next.revalidate` (Replay 1h, store data 1 day, tags 1 week).

Steam Replay covers online playtime from Jan 1 to Dec 14 (GMT).

## Exporting

`lib/capture.ts` clones the card off-screen at design size, inlines every
image as a data URL (cached across cards), reuses one embedded-font CSS
string, and renders with html-to-image at 2× to a Blob. If a Steam CDN
edge drops CORS headers, the image is refetched through the same-origin
`/api/img` proxy. On touch devices
it opens the share sheet with the PNG files; elsewhere it downloads a PNG or
a zip of all cards (stored, not deflated, since PNGs are already compressed).

## Layout

```
app/
  page.tsx                        landing (sign in or paste a profile link)
  troubleshoot/page.tsx           common fixes (private Replay, game details, exports)
  api/img/route.ts                same-origin proxy for Steam images (allowlisted hosts)
  go/route.ts                     profile link / vanity / ID → /wrapped/<id>
  wrapped/[steamid]/page.tsx      yearly Wrapped (server: loads data)
  u/[steamid]/page.tsx            recent-activity card
  api/auth/…                      Steam OpenID sign-in, logout
components/
  WrappedStudio.tsx               editor + card gallery + export
  cards/*.tsx                     the nine cards; theme.ts palettes; kit.tsx shared bits
lib/
  steam.ts                        Steam Web API + store metadata
  yearInReview.ts                 Replay → WrappedBase (and library fallback)
  wrapped.ts                      derive(base, edits) → view; statuses; hash encoding
  topo.ts                         contour map + ridgelines
  capture.ts                      PNG export, share, zip
  session.ts, openid.ts           signed cookie, OpenID verification
```

Not affiliated with Valve or Spotify.
