"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./Contact.module.css";

/** The primary contact action: a large mailto link with a small copy companion. */
export function EmailCopy({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  };

  return (
    <div className={styles.email}>
      <span className={styles.emailLabel}>Email — the fastest way to reach me</span>
      <div className={styles.emailRow}>
        <a href={`mailto:${email}`} className={styles.emailLink}>
          {email}
        </a>
        <button type="button" onClick={copy} className={styles.copy} data-copied={copied || undefined}>
          <span aria-live="polite">{copied ? "Copied ✓" : "Copy"}</span>
          <span className="visually-hidden"> email address</span>
        </button>
      </div>
    </div>
  );
}
