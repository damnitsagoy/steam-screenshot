"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

type Props = {
  /** Design-pixel width of the inner content (e.g. 540). */
  designWidth: number;
  /** Design-pixel height of the inner content (e.g. 960). */
  designHeight: number;
  /** Max width the scaled preview may occupy on screen. */
  maxWidth?: number;
  children: ReactNode;
  className?: string;
};

/**
 * Renders children at fixed design dimensions and scales them visually
 * (CSS transform) to fit the available width. Layout sizes are unaffected,
 * so exports always capture the design size.
 */
export default function ScaleToFit({ designWidth, designHeight, maxWidth, children, className }: Props) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0); // 0 = not measured yet

  useLayoutEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    // ResizeObserver hands us the width; no extra layout read per frame.
    const observer = new ResizeObserver(([entry]) => {
      const w = entry.contentBoxSize?.[0]?.inlineSize ?? entry.contentRect.width;
      setScale((s) => (Math.abs(s - w / designWidth) > 0.001 ? w / designWidth : s));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [designWidth]);

  return (
    <div
      ref={wrapperRef}
      className={className}
      style={{
        width: "100%",
        maxWidth,
        aspectRatio: `${designWidth} / ${designHeight}`,
        position: "relative",
        overflow: "hidden",
        margin: "0 auto",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: designWidth,
          height: designHeight,
          transform: `scale(${scale || 1})`,
          transformOrigin: "top left",
          opacity: scale === 0 ? 0 : 1,
          transition: "opacity 120ms ease-out",
        }}
      >
        {children}
      </div>
    </div>
  );
}
