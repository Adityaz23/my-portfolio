import { ImageResponse } from "next/og";
import { profile } from "@/data/profile";

/** The card LinkedIn, Slack and X show when the site is shared. Rendered at build time. */
export const alt = `${profile.name}, ${profile.headline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#f3efe5",
          color: "#171713",
          fontFamily: "serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "2px solid #171713",
            paddingTop: 20,
            fontSize: 24,
            fontFamily: "monospace",
            color: "#5c5a52",
          }}
        >
          <span>{profile.monogram}</span>
          <span>{profile.location}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 96, lineHeight: 1, letterSpacing: -2 }}>{profile.name}</div>
          <div style={{ fontSize: 48, marginTop: 20, color: "#5b6240" }}>{profile.headline}</div>
        </div>
        <div style={{ display: "flex", fontSize: 26, fontFamily: "monospace", color: "#5c5a52" }}>
          {`Healthcare platform at ${profile.company} · ${profile.currently.stack.join(" · ")}`}
        </div>
      </div>
    ),
    size,
  );
}
