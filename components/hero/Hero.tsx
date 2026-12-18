"use client";

import { motion } from "motion/react";
import { ArrowDownRight, ArrowUpRight, FileText, Mail } from "lucide-react";
import { profile, social } from "@/data/profile";
import type { CategoryId } from "@/data/projects";
import { selectWorkTab } from "@/lib/work-tab";
import { ease } from "@/lib/utils";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { GitHubIcon, LinkedInIcon } from "@/components/ui/icons";
import styles from "./Hero.module.css";

export interface HeroIndexLine {
  text: string;
  tab: CategoryId;
  label: string;
  detail: string;
}

/**
 * The hero headline doubles as an index of the work: each line opens the
 * matching tab in Selected Work.
 */
export function Hero({ lines }: { lines: HeroIndexLine[] }) {
  const github = social("github");
  const linkedin = social("linkedin");

  return (
    <section id="top" className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.gridlines} aria-hidden="true">
        <div className="container">
          {Array.from({ length: 12 }).map((_, i) => (
            <span key={i} />
          ))}
        </div>
      </div>

      <div className={`container ${styles.inner}`}>
        <motion.dl
          className={styles.meta}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.9, ease, delay: 0.1 }}
        >
          <div>
            <dt>Now</dt>
            <dd>
              {profile.role}, {profile.company}
            </dd>
          </div>
          <div>
            <dt>Based in</dt>
            <dd>{profile.location}</dd>
          </div>
          {profile.email && (
            <div className={styles.metaWide}>
              <dt>Email</dt>
              <dd>
                <a href={`mailto:${profile.email}`} className={`draw-underline ${styles.metaLink}`}>
                  {profile.email}
                </a>
              </dd>
            </div>
          )}
          <div className={styles.metaWide}>
            <dt>Status</dt>
            <dd className={styles.status}>
              <span className={styles.dot} data-open={profile.status.open} aria-hidden="true" />
              {profile.status.label}
            </dd>
          </div>
        </motion.dl>

        {/* The one-line answer to "who is this?" — the index below is navigation, not the title. */}
        <motion.h1
          id="hero-title"
          className={styles.title}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease, delay: 0.15 }}
        >
          <span className={styles.titleName}>{profile.name}</span>,{" "}
          {/* Lower-case only the first letter, so acronyms like "AI" survive. */}
          {profile.headline.charAt(0).toLowerCase() + profile.headline.slice(1)}.
          <span className={styles.titleSub}>Building production healthcare software at {profile.company}.</span>
        </motion.h1>

        <div className={styles.headline}>
          {lines.map((line, i) => (
            <a
              key={line.tab}
              href={`/?tab=${line.tab}#work`}
              className={styles.line}
              data-step={i}
              onClick={(e) => {
                e.preventDefault();
                selectWorkTab(line.tab);
              }}
            >
              <span className={styles.mask}>
                <motion.span
                  className={styles.lineText}
                  initial={{ y: "105%" }}
                  animate={{ y: "0%" }}
                  transition={{ duration: 1.1, ease, delay: 0.25 + i * 0.12 }}
                >
                  {line.text}
                </motion.span>
              </span>
              <motion.span
                className={styles.lineMeta}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, ease, delay: 0.75 + i * 0.12 }}
              >
                <ArrowDownRight size={16} aria-hidden="true" className={styles.lineArrow} />
                <span>
                  <span className={styles.lineLabel}>{line.label}</span>
                  <span className={styles.lineDetail}>{line.detail}</span>
                </span>
              </motion.span>
            </a>
          ))}
        </div>

        <motion.div
          className={styles.lede}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease, delay: 0.95 }}
        >
          <p className={styles.intro}>{profile.intro}</p>
          <div className={styles.actions}>
            <ButtonLink
              href="/#work"
              icon={<ArrowDownRight size={16} />}
              onClick={(e) => {
                e.preventDefault();
                selectWorkTab("software");
              }}
            >
              Explore my work
            </ButtonLink>
            <ButtonLink href={profile.resume.href} newTab variant="outline" icon={<FileText size={16} />}>
              Résumé (PDF)
            </ButtonLink>
          </div>
          <ul className={styles.socials} role="list">
            {profile.email && (
              <li>
                <a href={`mailto:${profile.email}`}>
                  <Mail size={15} aria-hidden="true" />
                  <span className="draw-underline">Email</span>
                </a>
              </li>
            )}
            <li>
              <a href={github.href} target="_blank" rel="noopener noreferrer">
                <GitHubIcon size={15} />
                <span className="draw-underline">GitHub</span>
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            </li>
            <li>
              <a href={linkedin.href} target="_blank" rel="noopener noreferrer">
                <LinkedInIcon size={15} />
                <span className="draw-underline">LinkedIn</span>
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            </li>
          </ul>
        </motion.div>

        <motion.aside
          className={styles.colophon}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.9, ease, delay: 1.15 }}
          aria-label="Currently working on"
        >
          <span className={styles.colophonLabel}>Currently</span>
          <p>{profile.currently.text}</p>
          <ul className={styles.colophonStack} role="list" aria-label="Stack">
            {profile.currently.stack.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </motion.aside>
      </div>
    </section>
  );
}
