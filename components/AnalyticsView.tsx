"use client";

import { useId, useState } from "react";
import { categoryLabel, type CategoryOption } from "@/lib/pipeline";
import { rand, fmtDate } from "@/lib/format";
import type { AnalyticsSummary, WeekBucket } from "@/lib/analytics";
import ChartIcon from "@/components/icons/ChartIcon";

// Validated via the dataviz skill's palette validator against this app's
// #050505 dark surface (node scripts/validate_palette.js) — do not tweak
// without re-running it; both pairs failed on the first (brand-literal) try.
const YOUTUBE_COLOR = "#f4432e";
const TIKTOK_COLOR = "#0ea5a5";
// Third stacked series; the three together pass the validator on both the
// #050505 dark and the white light surface.
const LINKEDIN_COLOR = "#6d5bd0";
const SERIES = [
  { key: "youtube", label: "YouTube", color: YOUTUBE_COLOR },
  { key: "tiktok", label: "TikTok", color: TIKTOK_COLOR },
  { key: "linkedin", label: "LinkedIn", color: LINKEDIN_COLOR },
] as const;
// Validated the same way as YOUTUBE_COLOR/TIKTOK_COLOR above; cycles for orgs with more
// than 3 categories (a 4th+ category repeats a color rather than using an unvalidated one).
const CATEGORY_PALETTE = ["#7c3aed", "#0d9488", "#2563eb"];
function categoryColor(categories: CategoryOption[], key: string): string {
  const i = categories.findIndex((c) => c.key === key);
  return CATEGORY_PALETTE[(i < 0 ? 0 : i) % CATEGORY_PALETTE.length];
}

function fmtSigned(n: number): string {
  return `${n >= 0 ? "+" : ""}${n.toLocaleString()}`;
}

function WeeklyOutputChart({ weeks }: { weeks: WeekBucket[] }) {
  const gradId = useId();
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...weeks.map((w) => w.youtube + w.tiktok + w.linkedin));
  const width = 640;
  const height = 180;
  const padBottom = 22;
  const gap = 6;
  const barW = (width - gap * (weeks.length - 1)) / weeks.length;
  const scale = (v: number) => (v / max) * (height - padBottom - 8);

  return (
    <div style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" style={{ display: "block", overflow: "visible" }} role="img" aria-label="Items published per week, last 12 weeks">
        <defs>
          <clipPath id={gradId}>
            <rect x="0" y="0" width={width} height={height - padBottom} rx="4" />
          </clipPath>
        </defs>
        <line x1="0" y1={height - padBottom} x2={width} y2={height - padBottom} stroke="var(--line)" strokeWidth="1" />
        {weeks.map((w, i) => {
          const x = i * (barW + gap);
          const baseY = height - padBottom;
          // Stack bottom-up in SERIES order, with a 2px surface gap between segments.
          let top = baseY;
          const segments = SERIES.flatMap((s) => {
            const h = scale(w[s.key]);
            if (h <= 0) return [];
            if (top < baseY) top -= 2;
            top -= h;
            return [{ ...s, y: top, h }];
          });
          const isHover = hover === i;
          return (
            <g
              key={w.weekStart}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover((h) => (h === i ? null : h))}
              style={{ cursor: "pointer" }}
            >
              <rect x={x} y={0} width={barW} height={height - padBottom} fill="transparent" />
              {segments.map((seg) => (
                <rect
                  key={seg.key}
                  x={x}
                  y={seg.y}
                  width={barW}
                  height={seg.h}
                  rx={2}
                  fill={seg.color}
                  opacity={isHover || hover === null ? 1 : 0.45}
                />
              ))}
              {segments.length === 0 ? (
                <rect x={x} y={baseY - 2} width={barW} height={2} rx={1} fill="var(--line)" />
              ) : null}
              {i % 2 === 0 ? (
                <text
                  x={x + barW / 2}
                  y={height - 6}
                  textAnchor="middle"
                  fontFamily="var(--mono)"
                  fontSize="9.5"
                  fill="var(--muted)"
                >
                  {fmtDate(w.weekStart).replace(/ \d{4}$/, "")}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
      {hover !== null ? (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: `${(hover / weeks.length) * 100}%`,
            transform: hover > weeks.length - 3 ? "translateX(-100%)" : "none",
            background: "var(--raised, var(--sunk))",
            border: "1px solid var(--line)",
            borderRadius: 6,
            padding: "8px 10px",
            fontSize: 12,
            fontFamily: "var(--mono)",
            color: "var(--ink)",
            pointerEvents: "none",
            whiteSpace: "nowrap",
            zIndex: 2,
          }}
        >
          <div style={{ color: "var(--muted)", marginBottom: 4 }}>Week of {fmtDate(weeks[hover].weekStart)}</div>
          {SERIES.map((s) => (
            <div key={s.key}>
              <span style={{ color: s.color }}>●</span> {s.label}: {weeks[hover][s.key]}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default function AnalyticsView({ summary, categories }: { summary: AnalyticsSummary; categories: CategoryOption[] }) {
  const totalCategory = summary.categoryMix.reduce((a, c) => a + c.count, 0);

  return (
    <div className="wrap">
      <header className="page-header">
        <div className="page-title">
          <span className="page-icon">
            <ChartIcon size={36} />
          </span>
          <div>
            <h1>Analytics</h1>
            <p className="sub">How the channel is actually performing — output, growth, spend, and speed</p>
          </div>
        </div>
      </header>

      <div className="stats">
        <div className="stat">
          <b>{summary.publishedLast30Days}</b>
          <span>published, last 30 days</span>
        </div>
        <div className="stat">
          <b>{summary.videosPerWeek}</b>
          <span>avg videos / week (12wk)</span>
        </div>
        <div className="stat">
          <b>{summary.avgIdeaToPublishedDays ?? "—"}</b>
          <span>
            avg days, idea → published
            {summary.cycleTimeSampleSize > 0 && summary.cycleTimeSampleSize < 5
              ? ` (n=${summary.cycleTimeSampleSize})`
              : ""}
          </span>
        </div>
        <div className="stat">
          <b>{rand(summary.avgSpendPerVideo)}</b>
          <span>avg spend / video</span>
        </div>
        <div className="stat">
          <b>{summary.subsGained30d != null ? fmtSigned(summary.subsGained30d) : "—"}</b>
          <span>subscribers gained (30d)</span>
        </div>
        <div className="stat">
          <b>{summary.followersGained30d != null ? fmtSigned(summary.followersGained30d) : "—"}</b>
          <span>TikTok followers gained (30d)</span>
        </div>
        <div className="stat">
          <b>{summary.linkedinFollowersGained30d != null ? fmtSigned(summary.linkedinFollowersGained30d) : "—"}</b>
          <span>LinkedIn followers gained (30d)</span>
        </div>
        <div className="stat">
          <b>{summary.inPipeline}</b>
          <span>in pipeline right now</span>
        </div>
        <div className="stat">
          <b>{summary.completionRatePct != null ? `${summary.completionRatePct}%` : "—"}</b>
          <span>ideas that reached published</span>
        </div>
      </div>

      <section style={{ marginTop: 40 }}>
        <h2 style={{ fontFamily: "var(--display)", fontSize: 20, margin: "0 0 4px" }}>Weekly output</h2>
        <p className="sub" style={{ margin: "0 0 16px" }}>Videos, clips and posts published per week, last 12 weeks</p>
        <WeeklyOutputChart weeks={summary.weeklyOutput} />
        <div className="legend">
          {SERIES.map((s) => (
            <span key={s.key}><i className="sw" style={{ background: s.color }} />{s.label}</span>
          ))}
        </div>
      </section>

      <section style={{ marginTop: 40 }}>
        <h2 style={{ fontFamily: "var(--display)", fontSize: 20, margin: "0 0 4px" }}>Content mix</h2>
        <p className="sub" style={{ margin: "0 0 16px" }}>Category split across everything published</p>
        {totalCategory > 0 ? (
          <>
            <div className="pipe" aria-hidden="true">
              {summary.categoryMix
                .filter((c) => c.count > 0)
                .map((c) => (
                  <i
                    key={c.category}
                    style={{ width: `${(c.count / totalCategory) * 100}%`, background: categoryColor(categories, c.category) }}
                    title={`${categoryLabel(categories, c.category)}: ${c.count}`}
                  />
                ))}
            </div>
            <div className="legend">
              {summary.categoryMix.map((c) => (
                <span key={c.category}>
                  <i className="sw" style={{ background: categoryColor(categories, c.category) }} />
                  {categoryLabel(categories, c.category)} {c.count} ({Math.round((c.count / totalCategory) * 100)}%)
                </span>
              ))}
            </div>
          </>
        ) : (
          <div className="tablewrap">
            <div className="empty">Nothing published yet — this fills in once the first video or clip goes live.</div>
          </div>
        )}
      </section>
    </div>
  );
}
