import { existsSync } from "node:fs";
import path from "node:path";
import { ArrowDown, ArrowUpRight, Mail } from "lucide-react";
import { profile, social } from "@/data/profile";
import { SocialIcon } from "@/components/ui/icons";
import { Reveal } from "@/components/animations/Reveal";
import { EmailCopy } from "./EmailCopy";
import { GlyphFlower } from "./GlyphFlower";
import styles from "./Contact.module.css";

/** Source for the glyph flower. Until the file exists, the flower draws a procedural placeholder. */
const FLOWER_IMAGE = "/images/contact-flower.png";
// Checked at build time (this is a server component), so a missing file never causes a 404 in the browser.
const flowerSrc = existsSync(path.join(process.cwd(), "public", FLOWER_IMAGE)) ? FLOWER_IMAGE : null;

export function Contact() {
  const linkedin = social("linkedin");

  return (
    <section id="contact" className={`section ${styles.section}`} aria-labelledby="contact-title">
      <div className="container">
        <p className={`label ${styles.label}`}>
          <span>05</span>
          <span>Contact</span>
        </p>

        <div className={styles.top}>
          <Reveal className={styles.headlineWrap}>
            <h2 id="contact-title" className={styles.headline}>
              Have something interesting to build?
            </h2>
          </Reveal>
          <GlyphFlower src={flowerSrc} className={styles.flower} />
        </div>

        <div className={styles.grid}>
          <div className={styles.primary}>
            <p className={styles.lede}>
              I&apos;m open to roles, collaborations and good technical conversations — full-stack, LLM systems or
              AI infrastructure.
            </p>
            {profile.email ? (
              <>
                <EmailCopy email={profile.email} />
                <a href={linkedin.href} target="_blank" rel="noopener noreferrer" className={styles.secondary}>
                  <span className={styles.secondaryText}>Or message me on LinkedIn</span>
                  <ArrowUpRight size={20} aria-hidden="true" />
                </a>
              </>
            ) : (
              <div className={styles.email}>
                <a href={linkedin.href} target="_blank" rel="noopener noreferrer" className={styles.emailLink}>
                  Message me on LinkedIn
                </a>
                <p className={styles.fallback}>The quickest way to reach me.</p>
              </div>
            )}
          </div>

          <ul className={styles.channels} role="list">
            {profile.email && (
              <li>
                <a href={`mailto:${profile.email}`} className={styles.channel}>
                  <span className={styles.channelIcon} aria-hidden="true">
                    <Mail size={18} />
                  </span>
                  <span className={styles.channelName}>Email</span>
                  <span className={`${styles.channelHandle} ${styles.channelHandleLong}`}>{profile.email}</span>
                  <ArrowUpRight size={18} className={styles.channelArrow} aria-hidden="true" />
                </a>
              </li>
            )}
            {profile.socials.map((s) => (
              <li key={s.id}>
                <a href={s.href} target="_blank" rel="noopener noreferrer" className={styles.channel}>
                  <span className={styles.channelIcon}>
                    <SocialIcon id={s.id} size={18} />
                  </span>
                  <span className={styles.channelName}>{s.label}</span>
                  <span className={styles.channelHandle}>{s.handle}</span>
                  <ArrowUpRight size={18} className={styles.channelArrow} aria-hidden="true" />
                </a>
              </li>
            ))}
            <li>
              <a href={profile.resume.href} download={profile.resume.fileName} className={styles.channel}>
                <span className={styles.channelIcon} aria-hidden="true">
                  <ArrowDown size={18} />
                </span>
                <span className={styles.channelName}>Résumé</span>
                <span className={styles.channelHandle}>PDF</span>
                <ArrowDown size={18} className={styles.channelArrowDown} aria-hidden="true" />
              </a>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
