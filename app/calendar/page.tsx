import Link from "next/link";
import { requireOrgSession } from "@/lib/org";
import { ITEM_COLOR, ITEM_KINDS, ITEM_PLATFORM_LABEL } from "@/lib/item-kinds";
import type { ItemKind } from "@/lib/types";
import {
  adjacentMonth,
  getMonthGrid,
  monthLabel,
  monthParam,
  parseMonthParam,
} from "@/lib/calendar";

export const dynamic = "force-dynamic";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

type CalItem = { id: string; title: string; kind: ItemKind };

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { month } = await searchParams;
  const { db } = await requireOrgSession();
  const { year, monthIndex0 } = parseMonthParam(month);
  const days = getMonthGrid(year, monthIndex0);
  const rangeStart = days[0].date;
  const rangeEnd = new Date(days[41].date.getTime() + 86400000);

  const [videos, clips, posts] = await Promise.all([
    db.youtubeVideo.findMany({
      where: { deletedAt: null, dueDate: { gte: rangeStart, lt: rangeEnd } },
      select: { id: true, title: true, dueDate: true },
    }),
    db.tiktokClip.findMany({
      where: { deletedAt: null, dueDate: { gte: rangeStart, lt: rangeEnd } },
      select: { id: true, title: true, dueDate: true },
    }),
    db.linkedinPost.findMany({
      where: { deletedAt: null, dueDate: { gte: rangeStart, lt: rangeEnd } },
      select: { id: true, title: true, dueDate: true },
    }),
  ]);

  const byDate = new Map<string, CalItem[]>();
  const rowsByKind: Record<ItemKind, { id: string; title: string; dueDate: Date | null }[]> = {
    youtube: videos,
    tiktok: clips,
    linkedin: posts,
  };
  for (const kind of ITEM_KINDS) {
    for (const r of rowsByKind[kind]) {
      const iso = r.dueDate!.toISOString().slice(0, 10);
      if (!byDate.has(iso)) byDate.set(iso, []);
      byDate.get(iso)!.push({ id: r.id, title: r.title, kind });
    }
  }

  const prev = adjacentMonth(year, monthIndex0, -1);
  const next = adjacentMonth(year, monthIndex0, 1);

  return (
    <div className="wrap">
      <header className="page-header">
        <div>
          <h1>Content calendar</h1>
          <p className="sub">Due, scheduled, and posted dates across YouTube, TikTok and LinkedIn</p>
        </div>
      </header>

      <div className="bar">
        <Link className="btn" href={`/calendar?month=${monthParam(prev.year, prev.monthIndex0)}`}>
          ← Prev
        </Link>
        <h2 style={{ fontFamily: "var(--display)", fontSize: 20, margin: 0 }}>
          {monthLabel(year, monthIndex0)}
        </h2>
        <Link className="btn" href={`/calendar?month=${monthParam(next.year, next.monthIndex0)}`}>
          Next →
        </Link>
        <span className="grow" />
        <Link className="btn" href="/calendar">
          Today
        </Link>
      </div>

      <div className="legend" style={{ marginBottom: 14 }}>
        {ITEM_KINDS.map((kind) => (
          <span key={kind}>
            <i className="sw" style={{ background: ITEM_COLOR[kind] }} /> {ITEM_PLATFORM_LABEL[kind]}
          </span>
        ))}
      </div>

      <div className="cal-grid">
        {WEEKDAYS.map((w) => (
          <div className="cal-weekday" key={w}>
            {w}
          </div>
        ))}
        {days.map((day) => {
          const items = byDate.get(day.iso) ?? [];
          return (
            <div
              key={day.iso}
              className={`cal-day${day.inMonth ? "" : " outside"}${day.isToday ? " today" : ""}`}
            >
              <span className="cal-daynum">{day.dayOfMonth}</span>
              {items.map((item) => (
                <Link
                  key={item.id}
                  href={`/${item.kind}?open=${item.id}`}
                  className="cal-item"
                  style={{ ["--c" as string]: ITEM_COLOR[item.kind] }}
                  title={item.title}
                >
                  <span
                    className="platform-dot"
                    style={{ background: ITEM_COLOR[item.kind] }}
                  />
                  {item.title}
                </Link>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
