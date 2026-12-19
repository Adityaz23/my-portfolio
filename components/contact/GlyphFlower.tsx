"use client";

import { useEffect, useRef } from "react";
import styles from "./GlyphFlower.module.css";

/* ================================================================== */
/* Tunables                                                            */
/* ================================================================== */

export type GlyphColorMode = "ink" | "iridescent";

/** "ink": the page's --ink colour. "iridescent": pink → violet → cyan with a chromatic split. */
const COLOR_MODE: GlyphColorMode = "ink";

/* Grid & glyphs (CSS px) */
const CELL = 9;
/**
 * Luminance cut-offs, dimmest → brightest. Below the first nothing is drawn; then:
 * tiny dot, small ring, ring, double ring, outlined square + dot, filled square.
 */
const GLYPH_THRESHOLDS = [0.1, 0.2, 0.32, 0.46, 0.6, 0.76] as const;
/** Opacity per glyph level (index 0 = empty). */
const LEVEL_ALPHA = [0, 0.32, 0.48, 0.6, 0.72, 0.86, 1] as const;
const DOT_SIZE = 1.4;
const SMALL_RING_R = 1.5;
const RING_R = 2.6;
const DOUBLE_RING_OUTER_R = 3.3;
const DOUBLE_RING_INNER_R = 1.3;
const SQUARE_HALF = 3.2;
const SQUARE_DOT_SIZE = 1.6;
const FILLED_SQUARE_HALF = 3.6;
const LINE_WIDTH = 1;

/* Source */
/** One luminance sample every N CSS px; the grid samples it bilinearly. */
const LUM_STEP = 2;
/** For the real image: set true if the flower is dark on a light background. */
const SOURCE_INVERT = false;
/** Contrast curve applied to source luminance (1 = linear). */
const LUM_GAMMA = 1;
/** Empty space kept around the flower, as a fraction of the box's smaller side. */
const FIT_PADDING = 0.04;
/** Points in the real image, as fractions of its width/height. */
const IMAGE_STEM_BASE = { x: 0.5, y: 0.98 };
const IMAGE_FLOWER_CENTER = { x: 0.5, y: 0.36 };

/* Layers */
const GHOST_OPACITY = 0.11;
const SCANLINE_GAP = 3;
const SCANLINE_ALPHA = 0.035;
/** Drift speed, CSS px per second (downwards). */
const SCANLINE_SPEED = 4;

/* Motion */
const SWAY_AMPLITUDE = 0.03; // radians, around the stem base
const SWAY_PERIOD = 7; // seconds
const LENS_RADIUS = 95;
const LENS_MIN_SCALE = 0.55; // sampling scale at the lens centre (1 = no magnification)
const LENS_BRIGHTEN = 0.14;
const RIPPLE_AMPLITUDE = 2.2; // CSS px
const RIPPLE_WAVELENGTH = 28; // CSS px
const RIPPLE_SPEED = 5; // radians per second
/** Per-frame (at 60fps) easing towards the cursor, and of the lens strength. */
const CURSOR_EASE = 0.14;
const LENS_FADE_EASE = 0.1;
/** How long a tap shows the lens on touch screens. */
const TAP_LENS_MS = 1100;
const DPR_MAX = 2;

/* Iridescent mode */
const IRIDESCENT_STOPS = [
  [255, 95, 162], // pink
  [139, 92, 246], // violet
  [34, 211, 238], // cyan
] as const;
/** Colour buckets per frame; glyphs are batched by bucket. */
const HUE_BUCKETS = 12;
const HUE_LUM_SHIFT = 0.35;
const HUE_SPEED = 0.04; // turns per second
const CHROMA_OFFSET = 1; // CSS px
const CHROMA_ALPHA = 0.35;
const CHROMA_MIN_LEVEL = 4; // double ring and up
const CHROMA_RED = "rgb(255, 48, 72)";
const CHROMA_CYAN = "rgb(0, 200, 255)";

/* ================================================================== */

const LEVELS = GLYPH_THRESHOLDS.length; // 6
const TAU = Math.PI * 2;

interface Props {
  /** Image to render, or null to draw the procedural placeholder flower. */
  src?: string | null;
  colorMode?: GlyphColorMode;
  className?: string;
}

/**
 * Decorative glyph-shader flower. Luminance is read from the source once per
 * size; each frame turns it into a grid of small canvas-drawn glyphs.
 */
export function GlyphFlower({ src = null, colorMode = COLOR_MODE, className }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!wrap || !canvas || !ctx) return;

    const iridescent = colorMode === "iridescent";
    const buckets = iridescent ? HUE_BUCKETS : 1;
    const keys = (LEVELS + 1) * buckets;
    const palette = iridescent ? buildPalette() : [];
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    /* ---------- source ---------- */
    let source: CanvasImageSource | null = null;
    let srcW = 0;
    let srcH = 0;
    let stemBase = IMAGE_STEM_BASE;
    let flowerCenter = IMAGE_FLOWER_CENTER;

    /* ---------- per-size state ---------- */
    let w = 0;
    let h = 0;
    let dpr = 1;
    let ink = "#171713";
    let lw = 0;
    let lh = 0;
    let lum = new Float32Array(0);
    const lumCanvas = document.createElement("canvas");
    const ghostCanvas = document.createElement("canvas");
    const scanCanvas = document.createElement("canvas");
    let cols = 0;
    let rows = 0;
    let gridX = 0;
    let gridY = 0;
    let level = new Uint8Array(0);
    let bucket = new Uint8Array(0);
    let order = new Int32Array(0);
    const counts = new Int32Array(keys);
    const starts = new Int32Array(keys + 1);
    let pivotX = 0;
    let pivotY = 0;
    let centerX = 0;
    let centerY = 0;

    /* ---------- live state ---------- */
    let built = false;
    let inView = false;
    let running = false;
    let raf = 0;
    let last = 0;
    let reduced = reduceQuery.matches;
    let lens = 0; // 0..1 strength
    let lensTarget = 0;
    let curX = 0;
    let curY = 0;
    let targetX = 0;
    let targetY = 0;
    let tapUntil = 0;

    function build() {
      const rect = wrap!.getBoundingClientRect();
      w = Math.round(rect.width);
      h = Math.round(rect.height);
      if (!source || w < 2 || h < 2) return false;

      dpr = Math.min(DPR_MAX, window.devicePixelRatio || 1);
      canvas!.width = Math.round(w * dpr);
      canvas!.height = Math.round(h * dpr);
      ink = getComputedStyle(wrap!).getPropertyValue("--ink").trim() || ink;
      const [ir, ig, ib] = parseColor(ink);

      // Fit the source inside the box, centred and standing on the bottom edge.
      const pad = FIT_PADDING * Math.min(w, h);
      const scale = Math.min((w - pad * 2) / srcW, (h - pad) / srcH);
      const fitW = srcW * scale;
      const fitH = srcH * scale;
      const fitX = (w - fitW) / 2;
      const fitY = h - fitH;
      pivotX = fitX + stemBase.x * fitW;
      pivotY = fitY + stemBase.y * fitH;
      centerX = fitX + flowerCenter.x * fitW;
      centerY = fitY + flowerCenter.y * fitH;

      // Luminance, read once per size.
      lw = Math.ceil(w / LUM_STEP);
      lh = Math.ceil(h / LUM_STEP);
      lumCanvas.width = lw;
      lumCanvas.height = lh;
      const lctx = lumCanvas.getContext("2d", { willReadFrequently: true })!;
      lctx.clearRect(0, 0, lw, lh);
      lctx.drawImage(source, fitX / LUM_STEP, fitY / LUM_STEP, fitW / LUM_STEP, fitH / LUM_STEP);
      const px = lctx.getImageData(0, 0, lw, lh).data;
      lum = new Float32Array(lw * lh);
      for (let i = 0, p = 0; i < lum.length; i++, p += 4) {
        let l = (0.2126 * px[p] + 0.7152 * px[p + 1] + 0.0722 * px[p + 2]) / 255;
        if (SOURCE_INVERT) l = 1 - l;
        l *= px[p + 3] / 255;
        lum[i] = LUM_GAMMA === 1 ? l : Math.pow(l, LUM_GAMMA);
      }

      // Ghost: the luminance as alpha, tinted to ink.
      ghostCanvas.width = lw;
      ghostCanvas.height = lh;
      const gctx = ghostCanvas.getContext("2d")!;
      const ghost = gctx.createImageData(lw, lh);
      for (let i = 0, p = 0; i < lum.length; i++, p += 4) {
        ghost.data[p] = ir;
        ghost.data[p + 1] = ig;
        ghost.data[p + 2] = ib;
        ghost.data[p + 3] = Math.min(255, lum[i] * 255);
      }
      gctx.putImageData(ghost, 0, 0);

      // Scanlines, faded out radially so the box never shows as a rectangle.
      scanCanvas.width = Math.round(w * dpr);
      scanCanvas.height = Math.round((h + SCANLINE_GAP) * dpr);
      const sctx = scanCanvas.getContext("2d")!;
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sctx.clearRect(0, 0, w, h + SCANLINE_GAP);
      sctx.fillStyle = ink;
      sctx.globalAlpha = SCANLINE_ALPHA;
      for (let y = 0; y < h + SCANLINE_GAP; y += SCANLINE_GAP) sctx.fillRect(0, y, w, 1);
      sctx.globalAlpha = 1;
      sctx.globalCompositeOperation = "destination-in";
      const reach = Math.max(fitW, fitH) * 0.62;
      const fade = sctx.createRadialGradient(centerX, centerY + fitH * 0.1, 0, centerX, centerY + fitH * 0.1, reach);
      fade.addColorStop(0, "rgba(0,0,0,1)");
      fade.addColorStop(0.6, "rgba(0,0,0,0.8)");
      fade.addColorStop(1, "rgba(0,0,0,0)");
      sctx.fillStyle = fade;
      sctx.fillRect(0, 0, w, h + SCANLINE_GAP);
      sctx.globalCompositeOperation = "source-over";

      // Glyph grid.
      cols = Math.floor(w / CELL);
      rows = Math.floor(h / CELL);
      gridX = (w - cols * CELL) / 2 + CELL / 2;
      gridY = (h - rows * CELL) / 2 + CELL / 2;
      const n = cols * rows;
      level = new Uint8Array(n);
      bucket = new Uint8Array(n);
      order = new Int32Array(n);

      built = true;
      return true;
    }

    function sampleLum(x: number, y: number) {
      const fx = x / LUM_STEP - 0.5;
      const fy = y / LUM_STEP - 0.5;
      if (fx < 0 || fy < 0 || fx >= lw - 1 || fy >= lh - 1) return 0;
      const ix = fx | 0;
      const iy = fy | 0;
      const tx = fx - ix;
      const ty = fy - iy;
      const i = iy * lw + ix;
      const a = lum[i] + (lum[i + 1] - lum[i]) * tx;
      const b = lum[i + lw] + (lum[i + lw + 1] - lum[i + lw]) * tx;
      return a + (b - a) * ty;
    }

    /** Adds one glyph to the current path. part 0 = stroked outline, 1 = filled shape. */
    function traceGlyph(lvl: number, part: number, x: number, y: number) {
      switch (lvl) {
        case 1:
          if (part === 1) ctx!.rect(x - DOT_SIZE / 2, y - DOT_SIZE / 2, DOT_SIZE, DOT_SIZE);
          break;
        case 2:
          if (part === 0) circle(x, y, SMALL_RING_R);
          break;
        case 3:
          if (part === 0) circle(x, y, RING_R);
          break;
        case 4:
          if (part === 0) {
            circle(x, y, DOUBLE_RING_OUTER_R);
            circle(x, y, DOUBLE_RING_INNER_R);
          }
          break;
        case 5:
          if (part === 0) ctx!.rect(x - SQUARE_HALF, y - SQUARE_HALF, SQUARE_HALF * 2, SQUARE_HALF * 2);
          else ctx!.rect(x - SQUARE_DOT_SIZE / 2, y - SQUARE_DOT_SIZE / 2, SQUARE_DOT_SIZE, SQUARE_DOT_SIZE);
          break;
        case 6:
          if (part === 1)
            ctx!.rect(x - FILLED_SQUARE_HALF, y - FILLED_SQUARE_HALF, FILLED_SQUARE_HALF * 2, FILLED_SQUARE_HALF * 2);
          break;
      }
    }

    function circle(x: number, y: number, r: number) {
      ctx!.moveTo(x + r, y);
      ctx!.arc(x, y, r, 0, TAU);
    }

    const hasStroke = (lvl: number) => lvl >= 2 && lvl <= 5;
    const hasFill = (lvl: number) => lvl === 1 || lvl >= 5;

    /** Draws cells order[from..to) of one level as one stroke and/or one fill call. */
    function drawRange(lvl: number, from: number, to: number, dx: number) {
      for (let part = 0; part < 2; part++) {
        if (part === 0 ? !hasStroke(lvl) : !hasFill(lvl)) continue;
        ctx!.beginPath();
        for (let k = from; k < to; k++) {
          const idx = order[k];
          const i = idx % cols;
          const j = (idx - i) / cols;
          traceGlyph(lvl, part, gridX + i * CELL + dx, gridY + j * CELL);
        }
        if (part === 0) ctx!.stroke();
        else ctx!.fill();
      }
    }

    function render(now: number) {
      if (!built) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const time = reduced ? 0 : now / 1000;

      // Ease cursor and lens.
      if (tapUntil && now > tapUntil) {
        tapUntil = 0;
        lensTarget = 0;
      }
      const kc = 1 - Math.pow(1 - CURSOR_EASE, dt * 60);
      const kl = 1 - Math.pow(1 - LENS_FADE_EASE, dt * 60);
      curX += (targetX - curX) * kc;
      curY += (targetY - curY) * kc;
      lens += (lensTarget - lens) * kl;
      if (lens < 0.001) lens = 0;

      const sway = reduced ? 0 : SWAY_AMPLITUDE * Math.sin((time * TAU) / SWAY_PERIOD);
      const cs = Math.cos(-sway);
      const sn = Math.sin(-sway);

      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx!.globalCompositeOperation = "source-over";
      ctx!.clearRect(0, 0, w, h);

      // 1. Ghost image, swaying with the glyphs.
      ctx!.translate(pivotX, pivotY);
      ctx!.rotate(sway);
      ctx!.translate(-pivotX, -pivotY);
      ctx!.globalAlpha = GHOST_OPACITY;
      ctx!.drawImage(ghostCanvas, 0, 0, lw * LUM_STEP, lh * LUM_STEP);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 2. Scanlines, drifting down.
      const drift = reduced ? 0 : ((time * SCANLINE_SPEED) % SCANLINE_GAP) - SCANLINE_GAP;
      ctx!.globalAlpha = 1;
      ctx!.drawImage(scanCanvas, 0, drift, w, h + SCANLINE_GAP);

      // 3. Classify every cell.
      const lensOn = lens > 0;
      const r2 = LENS_RADIUS * LENS_RADIUS;
      const rippleK = TAU / RIPPLE_WAVELENGTH;
      counts.fill(0);
      for (let j = 0, idx = 0; j < rows; j++) {
        const y = gridY + j * CELL;
        for (let i = 0; i < cols; i++, idx++) {
          const x = gridX + i * CELL;
          let sx = x;
          let sy = y;
          let boost = 0;
          if (lensOn) {
            const dx = x - curX;
            const dy = y - curY;
            const d2 = dx * dx + dy * dy;
            if (d2 < r2) {
              const d = Math.sqrt(d2);
              const t = d / LENS_RADIUS;
              const e = t * t * (3 - 2 * t);
              const scale = LENS_MIN_SCALE + (1 - LENS_MIN_SCALE) * e;
              const ripple = reduced ? 0 : (RIPPLE_AMPLITUDE * Math.sin(d * rippleK - time * RIPPLE_SPEED) * (1 - t)) / (d || 1);
              const f = 1 + (scale - 1 - ripple) * lens;
              sx = curX + dx * f;
              sy = curY + dy * f;
              boost = LENS_BRIGHTEN * (1 - e) * lens;
            }
          }
          // Sway: rotate the sampling point around the stem base.
          const rx = sx - pivotX;
          const ry = sy - pivotY;
          const l = sampleLum(pivotX + rx * cs - ry * sn, pivotY + rx * sn + ry * cs) + boost;

          let lvl = 0;
          while (lvl < LEVELS && l >= GLYPH_THRESHOLDS[lvl]) lvl++;
          level[idx] = lvl;
          let b = 0;
          if (iridescent && lvl) {
            let hue = Math.atan2(y - centerY, x - centerX) / TAU + 0.5 + l * HUE_LUM_SHIFT + time * HUE_SPEED;
            hue -= Math.floor(hue);
            const u = hue < 0.5 ? hue * 2 : 2 - hue * 2;
            b = Math.min(buckets - 1, (u * buckets) | 0);
          }
          bucket[idx] = b;
          if (lvl) counts[lvl * buckets + b]++;
        }
      }

      // Counting sort by (level, bucket) so each batch is one draw call.
      starts[0] = 0;
      for (let k = 0; k < keys; k++) starts[k + 1] = starts[k] + counts[k];
      for (let k = 0; k < keys; k++) counts[k] = starts[k];
      for (let idx = 0, n = cols * rows; idx < n; idx++) {
        const lvl = level[idx];
        if (lvl) order[counts[lvl * buckets + bucket[idx]]++] = idx;
      }

      // 4. Glyphs.
      ctx!.lineWidth = LINE_WIDTH;
      for (let lvl = 1; lvl <= LEVELS; lvl++) {
        const from = starts[lvl * buckets];
        const to = starts[(lvl + 1) * buckets];
        if (from === to) continue;
        const alpha = LEVEL_ALPHA[lvl];

        if (iridescent && lvl >= CHROMA_MIN_LEVEL) {
          ctx!.globalAlpha = CHROMA_ALPHA * alpha;
          ctx!.strokeStyle = ctx!.fillStyle = CHROMA_RED;
          drawRange(lvl, from, to, CHROMA_OFFSET);
          ctx!.strokeStyle = ctx!.fillStyle = CHROMA_CYAN;
          drawRange(lvl, from, to, -CHROMA_OFFSET);
        }

        ctx!.globalAlpha = alpha;
        for (let b = 0; b < buckets; b++) {
          const s = starts[lvl * buckets + b];
          const e = starts[lvl * buckets + b + 1];
          if (s === e) continue;
          ctx!.strokeStyle = ctx!.fillStyle = iridescent ? palette[b] : ink;
          drawRange(lvl, s, e, 0);
        }
      }
      ctx!.globalAlpha = 1;
    }

    function frame(now: number) {
      render(now);
      raf = running ? requestAnimationFrame(frame) : 0;
    }

    function update() {
      const shouldRun = built && inView && !document.hidden && !reduced;
      if (shouldRun && !running) {
        running = true;
        last = 0;
        raf = requestAnimationFrame(frame);
      } else if (!shouldRun && running) {
        running = false;
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }

    /** A single frame: reduced motion, or a resize while paused. */
    function drawStatic() {
      if (!running && built) {
        lens = reduced ? 0 : lens;
        render(performance.now());
      }
    }

    function rebuild() {
      if (build()) {
        drawStatic();
        update();
      }
    }

    /* ---------- pointer ---------- */
    function localPoint(e: PointerEvent) {
      const r = canvas!.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    const inside = (x: number, y: number) => x >= 0 && y >= 0 && x <= w && y <= h;

    function onPointerMove(e: PointerEvent) {
      if (e.pointerType === "touch" || !running) return;
      const { x, y } = localPoint(e);
      if (inside(x, y)) {
        if (lens < 0.02) {
          curX = x;
          curY = y;
        }
        targetX = x;
        targetY = y;
        lensTarget = 1;
      } else {
        lensTarget = 0;
      }
    }
    function onPointerDown(e: PointerEvent) {
      if (e.pointerType === "mouse" || !running) return;
      const { x, y } = localPoint(e);
      if (!inside(x, y)) return;
      curX = targetX = x;
      curY = targetY = y;
      lensTarget = 1;
      tapUntil = performance.now() + TAP_LENS_MS;
    }
    function onPointerLeave() {
      lensTarget = 0;
    }

    /* ---------- wiring ---------- */
    const ro = new ResizeObserver(rebuild);
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    const onVisibility = () => update();
    const onReduce = () => {
      reduced = reduceQuery.matches;
      lensTarget = 0;
      lens = 0;
      update();
      drawStatic();
    };

    let disposed = false;
    function applySource(img: CanvasImageSource, iw: number, ih: number, stem: typeof IMAGE_STEM_BASE, center: typeof IMAGE_FLOWER_CENTER) {
      if (disposed) return;
      source = img;
      srcW = iw;
      srcH = ih;
      stemBase = stem;
      flowerCenter = center;
      rebuild();
    }
    function applyPlaceholder() {
      const p = drawPlaceholderFlower();
      applySource(p.canvas, p.canvas.width, p.canvas.height, p.stemBase, p.center);
    }

    if (src) {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => applySource(img, img.naturalWidth, img.naturalHeight, IMAGE_STEM_BASE, IMAGE_FLOWER_CENTER);
      img.onerror = applyPlaceholder;
      img.src = src;
    } else {
      applyPlaceholder();
    }

    ro.observe(wrap);
    io.observe(wrap);
    document.addEventListener("visibilitychange", onVisibility);
    reduceQuery.addEventListener("change", onReduce);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);

    return () => {
      disposed = true;
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      reduceQuery.removeEventListener("change", onReduce);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [src, colorMode]);

  return (
    <div ref={wrapRef} className={`${styles.wrap} ${className ?? ""}`} aria-hidden="true">
      <canvas ref={canvasRef} className={styles.canvas} />
    </div>
  );
}

/* ================================================================== */
/* Helpers                                                             */
/* ================================================================== */

/** Any CSS colour → [r, g, b], via a 1×1 canvas (runs once per size, never per frame). */
function parseColor(color: string): [number, number, number] {
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.fillStyle = color;
  x.fillRect(0, 0, 1, 1);
  const d = x.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}

/** HUE_BUCKETS colour strings along pink → violet → cyan. */
function buildPalette() {
  const out: string[] = [];
  for (let b = 0; b < HUE_BUCKETS; b++) {
    const u = (b + 0.5) / HUE_BUCKETS; // 0..1
    const seg = u < 0.5 ? 0 : 1;
    const t = u < 0.5 ? u * 2 : (u - 0.5) * 2;
    const a = IRIDESCENT_STOPS[seg];
    const c = IRIDESCENT_STOPS[seg + 1];
    const mix = (k: number) => Math.round(a[k] + (c[k] - a[k]) * t);
    out.push(`rgb(${mix(0)}, ${mix(1)}, ${mix(2)})`);
  }
  return out;
}

/**
 * Stand-in until /public/images/contact-flower.png exists: five layers of
 * overlapping rounded petals with bright edges, a stem and a leaf, drawn
 * light-on-transparent so brightness maps straight to glyph size.
 */
function drawPlaceholderFlower() {
  const W = 600;
  const H = 760;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const cx = 300;
  const cy = 255;
  const stemX = 288;

  // Stem.
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(cx, cy + 40);
  g.quadraticCurveTo(cx + 34, 520, stemX, H - 4);
  g.strokeStyle = "rgba(255,255,255,0.42)";
  g.lineWidth = 20;
  g.stroke();
  g.strokeStyle = "rgba(255,255,255,0.85)";
  g.lineWidth = 2.5;
  g.stroke();

  // Leaf, off the stem to the right.
  g.save();
  g.translate(cx + 22, 548);
  g.rotate(-0.62);
  const leafLen = 170;
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(leafLen * 0.25, -48, leafLen * 0.75, -44, leafLen, 0);
  g.bezierCurveTo(leafLen * 0.75, 40, leafLen * 0.25, 44, 0, 0);
  const leafFill = g.createRadialGradient(leafLen * 0.45, 0, 4, leafLen * 0.45, 0, leafLen * 0.6);
  leafFill.addColorStop(0, "rgba(255,255,255,0.22)");
  leafFill.addColorStop(0.7, "rgba(255,255,255,0.5)");
  leafFill.addColorStop(1, "rgba(255,255,255,0.8)");
  g.fillStyle = leafFill;
  g.fill();
  g.strokeStyle = "rgba(255,255,255,0.95)";
  g.lineWidth = 2.5;
  g.stroke();
  g.beginPath();
  g.moveTo(4, 0);
  g.quadraticCurveTo(leafLen * 0.5, -6, leafLen - 6, 0);
  g.strokeStyle = "rgba(255,255,255,0.75)";
  g.lineWidth = 2;
  g.stroke();
  g.restore();

  // Petals: outer layers first, each layer smaller, brighter and rotated.
  const layers = [
    { n: 9, len: 228, width: 0.5, rot: 0, glow: 0.62 },
    { n: 8, len: 186, width: 0.52, rot: 0.33, glow: 0.7 },
    { n: 7, len: 146, width: 0.55, rot: 0.12, glow: 0.8 },
    { n: 6, len: 106, width: 0.58, rot: 0.5, glow: 0.9 },
    { n: 5, len: 68, width: 0.62, rot: 0.2, glow: 1 },
  ];
  g.save();
  g.translate(cx, cy);
  g.scale(1, 0.84); // a slight tilt towards the viewer
  for (const L of layers) {
    const grad = g.createRadialGradient(0, 0, L.len * 0.08, 0, 0, L.len);
    grad.addColorStop(0, `rgba(255,255,255,${0.06 * L.glow})`);
    grad.addColorStop(0.5, `rgba(255,255,255,${0.2 * L.glow})`);
    grad.addColorStop(0.85, `rgba(255,255,255,${0.5 * L.glow})`);
    grad.addColorStop(1, `rgba(255,255,255,${0.9 * L.glow})`);
    for (let i = 0; i < L.n; i++) {
      g.save();
      g.rotate(L.rot + (i / L.n) * TAU);
      const len = L.len;
      const half = L.width * len;
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(-half, -len * 0.22, -half * 0.95, -len * 0.86, 0, -len);
      g.bezierCurveTo(half * 0.95, -len * 0.86, half, -len * 0.22, 0, 0);
      // Dark base first so inner petals hide the ones behind them, then light.
      g.fillStyle = "rgba(0,0,0,0.88)";
      g.globalCompositeOperation = "destination-out";
      g.fill();
      g.globalCompositeOperation = "source-over";
      g.fillStyle = grad;
      g.fill();
      g.strokeStyle = `rgba(255,255,255,${0.95 * L.glow})`;
      g.lineWidth = 5;
      g.stroke();
      g.restore();
    }
  }

  // Centre and a ring of stamens.
  const core = g.createRadialGradient(0, 0, 2, 0, 0, 30);
  core.addColorStop(0, "rgba(255,255,255,1)");
  core.addColorStop(0.6, "rgba(255,255,255,0.7)");
  core.addColorStop(1, "rgba(255,255,255,0.25)");
  g.beginPath();
  g.arc(0, 0, 28, 0, TAU);
  g.fillStyle = core;
  g.fill();
  g.fillStyle = "rgba(255,255,255,1)";
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    g.beginPath();
    g.arc(Math.cos(a) * 38, Math.sin(a) * 38, 3.6, 0, TAU);
    g.fill();
  }
  g.restore();

  return {
    canvas: c,
    stemBase: { x: stemX / W, y: 1 },
    center: { x: cx / W, y: cy / H },
  };
}
