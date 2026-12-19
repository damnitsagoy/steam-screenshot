"use client";

import { useState } from "react";
import { captureCard, downloadBlob } from "@/lib/capture";

type Props = { targetId: string; filename: string };

/** Exports the 540x960 card as a 1080x1920 PNG (see lib/capture.ts). */
export default function DownloadButton({ targetId, filename }: Props) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function handleDownload() {
    setErr(null);
    setBusy(true);
    try {
      const node = document.getElementById(targetId);
      if (!node) throw new Error(`no element with id="${targetId}"`);
      downloadBlob(await captureCard(node, 540, 960, 2), filename);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "download failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        onClick={handleDownload}
        disabled={busy}
        className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-ink shadow-lg transition hover:bg-white/90 disabled:opacity-50"
      >
        {busy ? "Rendering..." : "Download PNG"}
      </button>
      {err && <p className="text-xs text-red-300">{err}</p>}
    </div>
  );
}
