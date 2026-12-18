"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { MotionValue } from "motion/react";
import { cn } from "@/lib/utils";
import styles from "./LeapSection.module.css";

const STORAGE_KEY = "leap-sound";
const VOLUME = 0.8;
const FADE_MS = 600;
/** The section counts as "in view" once the room is mostly dark. */
const IN_VIEW = 0.6;

type Graph = { ctx: AudioContext; gain: GainNode; audio: HTMLAudioElement };

/**
 * Ambient soundtrack for the interlude. Off by default; once switched on (a user gesture,
 * so the browser allows it) it fades in while the section is in view and fades out and
 * pauses when it leaves. The choice is remembered for the session. Audio runs through a
 * Web Audio gain node because iOS ignores HTMLMediaElement.volume, so fades need it.
 */
export function SoundToggle({
  src,
  active,
  sectionRef,
  reduced,
}: {
  src: string;
  /** 0–1: how "present" the section is (the dim level). */
  active: MotionValue<number>;
  sectionRef: RefObject<HTMLElement | null>;
  reduced: boolean;
}) {
  const [on, setOn] = useState(false);
  const [playing, setPlaying] = useState(false);
  const graph = useRef<Graph | null>(null);
  const pauseTimer = useRef(0);
  const inView = useRef(false);

  const ensureGraph = useCallback((): Graph => {
    if (graph.current) return graph.current;
    const ctx = new AudioContext();
    const audio = new Audio(src);
    audio.loop = true;
    audio.preload = "auto";
    const gain = ctx.createGain();
    gain.gain.value = 0;
    ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination);
    graph.current = { ctx, gain, audio };
    return graph.current;
  }, [src]);

  const fadeTo = (g: Graph, value: number) => {
    const now = g.ctx.currentTime;
    g.gain.gain.cancelScheduledValues(now);
    g.gain.gain.setValueAtTime(g.gain.gain.value, now);
    g.gain.gain.linearRampToValueAtTime(value, now + FADE_MS / 1000);
  };

  const start = useCallback(() => {
    const g = ensureGraph();
    window.clearTimeout(pauseTimer.current);
    const go = () =>
      g.ctx
        .resume()
        .then(() => g.audio.play())
        .then(() => {
          fadeTo(g, VOLUME);
          setPlaying(true);
          return true;
        })
        .catch(() => false);
    go().then((ok) => {
      if (ok) return;
      // Restored from the session without a fresh gesture: start on the next interaction.
      const retry = () => {
        if (inView.current) go();
      };
      window.addEventListener("pointerdown", retry, { once: true });
      window.addEventListener("keydown", retry, { once: true });
    });
  }, [ensureGraph]);

  const stop = useCallback(() => {
    const g = graph.current;
    setPlaying(false);
    if (!g) return;
    fadeTo(g, 0);
    window.clearTimeout(pauseTimer.current);
    pauseTimer.current = window.setTimeout(() => g.audio.pause(), FADE_MS + 50);
  }, []);

  // Restore the session choice (never for reduced motion: nothing plays without an explicit press).
  useEffect(() => {
    if (!reduced && sessionStorage.getItem(STORAGE_KEY) === "on") setOn(true);
  }, [reduced]);

  // Follow the section in and out of view.
  useEffect(() => {
    if (reduced) {
      // No scroll-driven dimming here, so track visibility directly.
      const section = sectionRef.current;
      if (!section) return;
      const io = new IntersectionObserver(([e]) => {
        inView.current = e.isIntersecting;
        if (!on) return;
        if (e.isIntersecting) start();
        else stop();
      }, { threshold: 0.35 });
      io.observe(section);
      return () => io.disconnect();
    }
    const update = (v: number) => {
      const now = v > IN_VIEW;
      if (now === inView.current) return;
      inView.current = now;
      if (!on) return;
      if (now) start();
      else stop();
    };
    inView.current = active.get() > IN_VIEW;
    if (on && inView.current) start();
    return active.on("change", update);
  }, [active, on, reduced, sectionRef, start, stop]);

  useEffect(
    () => () => {
      window.clearTimeout(pauseTimer.current);
      graph.current?.audio.pause();
      graph.current?.ctx.close();
    },
    [],
  );

  const toggle = () => {
    const next = !on;
    setOn(next);
    sessionStorage.setItem(STORAGE_KEY, next ? "on" : "off");
    // Start inside the click itself so the browser counts it as user-initiated.
    if (next && inView.current) start();
    if (!next) stop();
  };

  return (
    <button
      type="button"
      className={cn(styles.sound, playing && styles.soundPlaying)}
      aria-pressed={on}
      onClick={toggle}
    >
      <span className={styles.eq} aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </span>
      <span>Sound {on ? "on" : "off"}</span>
    </button>
  );
}
