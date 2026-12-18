"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";
import { SoundToggle } from "./SoundToggle";
import styles from "./LeapSection.module.css";

const VIDEO_SRC = "/video/leap-scrub.mp4";
/** Shown while the video loads; matches the clip's first frame so nothing jumps. */
const FIRST_FRAME = "/video/leap-first.jpg";
/** Still shown instead of the video when the visitor prefers reduced motion. */
const STILL_FRAME = "/video/leap-poster.jpg";
const AUDIO_SRC = "/video/leap-audio.m4a";

/**
 * How quickly the video catches up with the scroll position, per frame (0–1).
 * Lower is smoother and floatier; higher is snappier. 0.15 ≈ settles in ~0.3s.
 */
const SMOOTHING = 0.15;

/**
 * The three beats of copy, and where each arrives in the pinned scroll (0–1).
 * Edit the words or nudge the timings here.
 */
const BEATS: { at: number; text: ReactNode }[] = [
  { at: 0.05, text: "Every project starts with a leap." },
  { at: 0.33, text: "Some fall before they fly." },
  { at: 0.6, text: <>Let&apos;s make yours <em>fly</em>.</> },
];
const CTA_AT = 0.76;
/** Opacity a line settles to once the next one arrives (desktop). On mobile lines swap fully. */
const PAST_LINE_OPACITY = 0.3;

const MOBILE_QUERY = "(max-width: 900px)";
/**
 * Resting values for reduced motion. Motion keeps the last inline values it applied,
 * so dropping the scroll-linked style isn't enough; the rest state has to be explicit.
 */
const STATIC = { opacity: 1, y: 0, pointerEvents: "auto" } as const;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const formatTime = (s: number) => {
  const t = Math.max(0, Math.floor(s));
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

/**
 * Interlude before Contact. The page "dims" to ink as the section arrives, a portrait
 * video is pinned and scrubbed by scroll, three lines of copy arrive in step with it,
 * and the lights come back up as Contact scrolls in.
 *
 * Section length lives in the CSS (--leap-length). Reduced-motion visitors get a still
 * frame on a dark band, the final line and the link; the video is never downloaded.
 */
export function LeapSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const figureRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const timeRef = useRef<HTMLSpanElement>(null);
  const mobile = useRef(false);
  const [reduced, setReduced] = useState(false);

  // Pinned span: 0 when the section's top meets the viewport top, 1 when its bottom meets the viewport bottom.
  const { scrollYProgress: progress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  // Arrival: the section's top travelling from the viewport bottom to the top.
  const { scrollYProgress: entry } = useScroll({ target: sectionRef, offset: ["start end", "start start"] });
  // Departure: the section's bottom travelling from the viewport bottom to the top (Contact arriving).
  const { scrollYProgress: exit } = useScroll({ target: sectionRef, offset: ["end end", "end start"] });

  // Like a film ending: the picture fades to black first, then the house lights come up.
  // (Function transforms throughout: Motion would otherwise hand plain range mappings to the
  // browser's ScrollTimeline, which mis-maps offsets on this sticky target.)
  const stageOpacity = useTransform(exit, (ex) => 1 - easeOut(clamp01(ex / 0.16)));
  // Once faded, the stage must not catch clicks meant for Contact underneath.
  const stagePointer = useTransform(stageOpacity, (o) => (o > 0.5 ? "auto" : "none"));
  const dim = useTransform([entry, exit], ([en, ex]: number[]) =>
    Math.min(easeOut(clamp01((en - 0.3) / 0.6)), 1 - easeOut(clamp01((ex - 0.12) / 0.3))),
  );
  // The print settles into place as the room darkens.
  const figureScale = useTransform(entry, (en) => 0.92 + 0.08 * easeOut(clamp01((en - 0.3) / 0.7)));
  const ctaOpacity = useTransform(progress, (v) => easeOut(clamp01((v - CTA_AT) / 0.06)));
  const ctaY = useTransform(progress, (v) => 12 * (1 - easeOut(clamp01((v - CTA_AT) / 0.08))));

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobileQuery = window.matchMedia(MOBILE_QUERY);
    const sync = () => {
      setReduced(motionQuery.matches);
      mobile.current = mobileQuery.matches;
    };
    sync();
    motionQuery.addEventListener("change", sync);
    mobileQuery.addEventListener("change", sync);
    return () => {
      motionQuery.removeEventListener("change", sync);
      mobileQuery.removeEventListener("change", sync);
    };
  }, []);

  // Darken the nav with the room, so it stays legible on ink.
  useEffect(() => {
    if (reduced) return;
    const root = document.documentElement;
    const unsubscribe = dim.on("change", (v) => root.toggleAttribute("data-leap-dim", v > 0.55));
    return () => {
      unsubscribe();
      root.removeAttribute("data-leap-dim");
    };
  }, [dim, reduced]);

  // Scrub: ease video time toward scroll position; drive the timecode, progress bar and ambient glow.
  useEffect(() => {
    const section = sectionRef.current;
    const video = videoRef.current;
    // Check the query directly too: `reduced` is still false on the first client render.
    if (!section || !video || reduced || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let current = 0;
    let loaded = false;
    let ready = false;
    let shownSecond = -1;
    let lastSample = 0;

    const sampler = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const sampleGlow = () => {
      const now = performance.now();
      if (!sampler || now - lastSample < 120) return;
      lastSample = now;
      sampler.canvas.width = 6;
      sampler.canvas.height = 10;
      sampler.drawImage(video, 0, 0, 6, 10);
      const px = sampler.getImageData(0, 0, 6, 10).data;
      let r = 0, g = 0, b = 0;
      for (let i = 0; i < px.length; i += 4) {
        r += px[i];
        g += px[i + 1];
        b += px[i + 2];
      }
      const n = px.length / 4;
      // Lift the average so dark scenes still cast a visible, coloured light.
      const lift = (c: number) => Math.round(Math.min(255, (c / n) * 1.35 + 18));
      figureRef.current?.style.setProperty("--glow", `${lift(r)} ${lift(g)} ${lift(b)}`);
    };

    const onReady = () => {
      ready = true;
      // iOS Safari only paints seeked frames once the video has played at least once.
      video.play().then(() => video.pause()).catch(() => {});
      sampleGlow();
    };

    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (!ready || !video.duration) return;
      const target = progress.get() * video.duration;
      current += (target - current) * SMOOTHING;
      // Skip sub-frame changes, and don't queue a new seek while one is still decoding.
      if (Math.abs(video.currentTime - current) > 1 / 60 && !video.seeking) {
        video.currentTime = current;
      }
      if (barRef.current) barRef.current.style.transform = `scaleX(${current / video.duration})`;
      const second = Math.floor(current);
      if (second !== shownSecond && timeRef.current) {
        shownSecond = second;
        timeRef.current.textContent = formatTime(second);
      }
    };

    // Only fetch the video as the section approaches, and only animate while it's near the screen.
    const observer = new IntersectionObserver(
      ([entryRecord]) => {
        if (entryRecord.isIntersecting) {
          if (!loaded) {
            loaded = true;
            video.addEventListener("loadeddata", onReady, { once: true });
            video.src = VIDEO_SRC;
            video.load();
          }
          if (!frame) frame = requestAnimationFrame(tick);
        } else if (frame) {
          cancelAnimationFrame(frame);
          frame = 0;
        }
      },
      { rootMargin: "150% 0px" },
    );
    observer.observe(section);
    video.addEventListener("seeked", sampleGlow);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      video.removeEventListener("loadeddata", onReady);
      video.removeEventListener("seeked", sampleGlow);
    };
  }, [progress, reduced]);

  return (
    <section
      ref={sectionRef}
      id="leap"
      className={cn(styles.section, reduced && styles.reduced)}
      aria-labelledby="leap-title"
    >
      <motion.div className={styles.dim} style={reduced ? undefined : { opacity: dim }} aria-hidden="true" />

      <div className={styles.pin}>
        <motion.div
          className={styles.stage}
          style={reduced ? STATIC : { opacity: stageOpacity, pointerEvents: stagePointer }}
        >
          <div className={styles.copy}>
            <h2 id="leap-title" className={styles.lines}>
              {BEATS.map((beat, i) => (
                <Line
                  key={i}
                  index={i}
                  progress={progress}
                  from={beat.at}
                  to={BEATS[i + 1]?.at}
                  mobile={mobile}
                  still={reduced}
                >
                  {beat.text}
                </Line>
              ))}
            </h2>
            <motion.a
              href="#contact"
              className={styles.cta}
              style={reduced ? STATIC : { opacity: ctaOpacity, y: ctaY }}
            >
              <span aria-hidden="true">↓</span> Let&apos;s talk
            </motion.a>
          </div>

          <motion.figure
            ref={figureRef}
            className={styles.figure}
            style={reduced ? { scale: 1 } : { scale: figureScale }}
          >
            <div className={styles.mount}>
              <div className={styles.screen}>
                <video
                  ref={videoRef}
                  className={styles.video}
                  poster={FIRST_FRAME}
                  muted
                  playsInline
                  preload="auto"
                  disablePictureInPicture
                  aria-hidden="true"
                  tabIndex={-1}
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={styles.still} src={STILL_FRAME} alt="" loading="lazy" decoding="async" />
              </div>
            </div>

            <motion.figcaption className={styles.caption} style={reduced ? { opacity: 1 } : { opacity: dim }}>
              <span className={styles.track} aria-hidden="true">
                <span ref={barRef} className={styles.bar} />
              </span>
              <span className={cn(styles.row, styles.rowFig)}>
                <span>Fig. 01 — Interlude</span>
                <span className={styles.time} aria-hidden="true">
                  <span ref={timeRef}>00:00</span> / 00:27
                </span>
              </span>
              <span className={styles.row}>
                <span className={styles.credit}>Video: ascii.in.motion</span>
                <SoundToggle src={AUDIO_SRC} active={dim} sectionRef={sectionRef} reduced={reduced} />
              </span>
            </motion.figcaption>
          </motion.figure>
        </motion.div>
      </div>
    </section>
  );
}

/** One line of copy, revealed by scroll position: rises, sharpens, then recedes when the next arrives. */
function Line({
  index,
  progress,
  from,
  to,
  mobile,
  still,
  children,
}: {
  index: number;
  progress: MotionValue<number>;
  from: number;
  to?: number;
  mobile: RefObject<boolean>;
  still: boolean;
  children: ReactNode;
}) {
  const arrive = (v: number) => easeOut(clamp01((v - from) / 0.09));
  const leave = (v: number) => (to === undefined ? 0 : easeOut(clamp01((v - to) / 0.06)));

  const opacity = useTransform(progress, (v) => {
    const floor = mobile.current ? 0 : PAST_LINE_OPACITY;
    return arrive(v) * (1 - leave(v) * (1 - floor));
  });
  const y = useTransform(progress, (v) => (1 - arrive(v)) * 28 - (mobile.current ? leave(v) * 18 : 0));
  const filter = useTransform(progress, (v) => `blur(${((1 - arrive(v)) * 6).toFixed(2)}px)`);

  return (
    <motion.span className={styles.line} style={still ? { ...STATIC, filter: "none" } : { opacity, y, filter }}>
      <span className={styles.lineIndex} aria-hidden="true">
        {String(index + 1).padStart(2, "0")}
      </span>
      <span className={styles.lineText}>{children} </span>
    </motion.span>
  );
}
