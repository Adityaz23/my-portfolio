"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { profile } from "@/data/profile";
import { cn, ease } from "@/lib/utils";
import styles from "./Navigation.module.css";

const links = [
  { id: "top", label: "Home", href: "/" },
  { id: "work", label: "Work", href: "/#work" },
  { id: "about", label: "About", href: "/#about" },
  { id: "stack", label: "Stack", href: "/#stack" },
  { id: "contact", label: "Contact", href: "/#contact" },
] as const;

/** Scroll distance at which the bar condenses into the pill, and where it expands again.
 *  The gap between the two stops it flickering if you stop scrolling near the threshold. */
const CONDENSE_AT = 100;
const EXPAND_AT = 64;

/** No overshoot: damping ratio ≈ 1 (35 / 2√300). Settles in ~450ms. */
const morph = { type: "spring", stiffness: 300, damping: 35 } as const;

export function Navigation() {
  const pathname = usePathname();
  const onHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [condensed, setCondensed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>("top");
  const menuButton = useRef<HTMLButtonElement>(null);

  // Two scroll states: a backdrop once the page moves, and the pill past the threshold.
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      setCondensed((was) => (was ? y > EXPAND_AT : y > CONDENSE_AT));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 860px)");
    const sync = () => setMobile(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  // Track which section is in view, for the active link.
  useEffect(() => {
    if (!onHome) return;
    // Every section counts, linked or not, so an unlinked one (the interlude) clears the highlight.
    const sections = Array.from(document.querySelectorAll<HTMLElement>("main section[id]"));
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => e.isIntersecting && setActive(e.target.id));
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [onHome]);

  // Mobile menu: lock scroll, close on Escape, return focus.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      menuButton.current?.focus();
    };
  }, [open]);

  const isActive = (id: string) => (onHome ? active === id : false);
  // The open sheet hangs off a full-width bar, so the pill steps aside while it's open.
  const pill = condensed && !open;
  const showName = !pill || mobile;

  return (
    <>
      <header
        className={cn(styles.bar, scrolled && !pill && styles.backdrop, pill && styles.condensed)}
        data-open={open || undefined}
      >
        <motion.nav
          layout
          transition={{ layout: morph }}
          className={cn(styles.inner, pill && styles.pill)}
          // Radius and shadow live in style so Motion corrects them while the box scales.
          style={{
            borderRadius: pill ? 999 : 0,
            boxShadow: pill
              ? "0 1px 2px rgba(23, 23, 19, 0.04), 0 10px 30px -12px rgba(23, 23, 19, 0.22)"
              : "0 0 0 rgba(23, 23, 19, 0), 0 0 0 -12px rgba(23, 23, 19, 0)",
          }}
          aria-label="Primary"
        >
          <motion.div layout transition={{ layout: morph }} className={styles.brand}>
            <Link href="/" className={styles.wordmark} aria-label={`${profile.name}, home`}>
              <span className={styles.mark}>{profile.monogram}</span>
              <AnimatePresence initial={false} mode="popLayout">
                {showName && (
                  <motion.span
                    key="name"
                    className={styles.wordName}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1, transition: { duration: 0.35, ease, delay: 0.12 } }}
                    exit={{ opacity: 0, transition: { duration: 0.15 } }}
                  >
                    {profile.name}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>
          </motion.div>

          <motion.ul layout transition={{ layout: morph }} className={styles.links} role="list">
            {links.map((l) => (
              <li key={l.id}>
                <Link
                  href={l.href}
                  className={cn(styles.link, isActive(l.id) && styles.active)}
                  aria-current={isActive(l.id) ? "true" : undefined}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </motion.ul>

          <motion.a
            layout
            transition={{ layout: morph }}
            href={profile.resume.href}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.resume}
          >
            Résumé
            <ArrowUpRight size={14} aria-hidden="true" />
            <span className="visually-hidden"> (PDF, opens in a new tab)</span>
          </motion.a>

          <motion.button
            layout
            transition={{ layout: morph }}
            ref={menuButton}
            type="button"
            className={styles.menuButton}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
          >
            <span className="visually-hidden">{open ? "Close menu" : "Open menu"}</span>
            {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </motion.button>
        </motion.nav>
      </header>

      {/* Kept outside <header>: its backdrop-filter would otherwise trap this fixed sheet. */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className={styles.sheet}
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.55, ease }}
          >
            <ul className={styles.sheetLinks} role="list">
              {links.map((l, i) => (
                <motion.li
                  key={l.id}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease, delay: 0.12 + i * 0.05 }}
                >
                  <Link href={l.href} onClick={() => setOpen(false)} className={styles.sheetLink}>
                    {l.label}
                  </Link>
                </motion.li>
              ))}
            </ul>
            <div className={styles.sheetFoot}>
              <a href={profile.resume.href} target="_blank" rel="noopener noreferrer" className={styles.sheetResume}>
                Résumé (PDF) <ArrowUpRight size={16} aria-hidden="true" />
              </a>
              <div className={styles.sheetSocials}>
                {profile.email && <a href={`mailto:${profile.email}`}>Email</a>}
                {profile.socials.map((s) => (
                  <a key={s.id} href={s.href} target="_blank" rel="noopener noreferrer">
                    {s.label}
                  </a>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
