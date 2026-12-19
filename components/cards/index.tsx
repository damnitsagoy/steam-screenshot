"use client";

import type { ComponentType } from "react";
import type { WrappedView } from "@/lib/wrapped";
import type { CardKey } from "./theme";
import IntroCard from "./IntroCard";
import HoursCard from "./HoursCard";
import TopGameCard from "./TopGameCard";
import MonthsCard from "./MonthsCard";
import StatusCard from "./StatusCard";
import SummaryCard from "./SummaryCard";
import TradingCard from "./TradingCard";
import ReceiptCard from "./ReceiptCard";
import EditorialCard from "./EditorialCard";
import WallCard from "./WallCard";
import PriceCard, { priceAvailable } from "./PriceCard";
import TimelineCard, { timelineAvailable } from "./TimelineCard";

export type CardDef = {
  key: CardKey;
  label: string;
  group: "story" | "single";
  Component: ComponentType<{ v: WrappedView; seed: string }>;
  available: (v: WrappedView) => boolean;
};

const hasGames = (v: WrappedView) => v.games.length > 0;

export const CARDS: CardDef[] = [
  { key: "intro", label: "Intro game", group: "story", Component: IntroCard, available: (v) => v.intro !== null },
  { key: "hours", label: "Hours (topography)", group: "story", Component: HoursCard, available: hasGames },
  { key: "top", label: "Number one", group: "story", Component: TopGameCard, available: hasGames },
  {
    key: "months",
    label: "Month by month",
    group: "story",
    Component: MonthsCard,
    available: (v) => v.months !== null && v.months.some((m) => m > 0),
  },
  { key: "status", label: "Player status", group: "story", Component: StatusCard, available: hasGames },
  { key: "summary", label: "Summary", group: "story", Component: SummaryCard, available: hasGames },
  { key: "wall", label: "The collection", group: "single", Component: WallCard, available: hasGames },
  { key: "price", label: "Price check", group: "single", Component: PriceCard, available: priceAvailable },
  { key: "timeline", label: "Time machine", group: "single", Component: TimelineCard, available: timelineAvailable },
  { key: "trading", label: "Trading card", group: "single", Component: TradingCard, available: hasGames },
  { key: "receipt", label: "Receipt", group: "single", Component: ReceiptCard, available: hasGames },
  { key: "editorial", label: "Magazine cover", group: "single", Component: EditorialCard, available: hasGames },
];
