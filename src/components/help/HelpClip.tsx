"use client";

import { useEffect, useRef, useState } from "react";
import { getBasePath } from "@/lib/base-path";

interface HelpClipProps {
  /**
   * Path of the MP4, such as /help/clips/pin-a-folder.mp4. A WebM of the same
   * name sits beside it and is tried first: some Chromium builds cannot play H.264.
   */
  src: string;
  /** Path of the still shown before the clip plays, and instead of it when motion is reduced */
  poster: string;
  /** What the clip shows, for screen readers and as the caption */
  label: string;
}

/**
 * A short, silent, looping screen recording in a help article. MDX passes this
 * at compile time (no import in .mdx files):
 *
 *   <HelpClip src="/help/clips/x.mp4" poster="/help/clips/x.png" label="..." />
 *
 * It plays only while on screen, and never on its own when the reader asks for
 * reduced motion. The button below it pauses and plays it.
 */
export function HelpClip({ src, poster, label }: HelpClipProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [basePath, setBasePath] = useState("");
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setBasePath(getBasePath());
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    const el = video.current;
    if (!el || reduced) return;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.play().catch(() => setPlaying(false));
        } else {
          el.pause();
        }
      },
      { threshold: 0.5 }
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, [reduced, basePath]);

  // <source> children are read once, so load again when the base path arrives.
  useEffect(() => {
    video.current?.load();
  }, [basePath]);

  const toggle = () => {
    const el = video.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => setPlaying(false));
    } else {
      el.pause();
    }
  };

  const at = (path: string) => (path.startsWith("/") ? `${basePath}${path}` : path);

  return (
    <figure className="my-8">
      <video
        ref={video}
        className="w-full rounded-xl border border-fd-border/10"
        poster={at(poster)}
        muted
        loop
        playsInline
        preload="none"
        aria-label={label}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onClick={toggle}
      >
        <source src={at(src.replace(/\.mp4$/, ".webm"))} type="video/webm" />
        <source src={at(src)} type="video/mp4" />
      </video>
      <figcaption className="mt-2 flex items-center justify-between gap-4 text-sm text-fd-muted-foreground">
        <span>{label}</span>
        <button
          type="button"
          onClick={toggle}
          className="shrink-0 rounded-md border border-fd-border/20 px-3 py-1 text-fd-foreground hover:bg-fd-foreground/10"
        >
          {playing ? "Pause" : "Play"}
        </button>
      </figcaption>
    </figure>
  );
}
