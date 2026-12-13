"use client";

import { useMemo } from "react";
import { TUBE_STATIONS, otherCount, sortedMix, TYPE_LABELS, type EventType, type WrapData } from "../data";
import { Arrow, Board, F, LINE, T, type SlideProps } from "./parts";
import { Plate, Sign, TileFrame, headline, note } from "./tile";
import { seeded } from "./tiles";

type P = SlideProps & { data: WrapData };

export function Cover({ data, ...frame }: P) {
  return (
    <TileFrame
      {...frame}
      label={`${frame.owner} 2026: a year of showing up. ${data.total} events across London. Touch in to start.`}
      band={{ text: "CENTRAL LINE", colour: "#7A1F1E", grout: "#4E1212" }}
      line={{ name: "CENTRAL · WESTBOUND", colour: LINE.central }}
      seed={7}
    >
      <Board style={{ left: 30, right: 30, top: 150, padding: "14px 18px 12px", gap: 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, lineHeight: 1 }}>
          <span>{`1 ${frame.owner} 2026`}</span>
          <span>NOW</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, lineHeight: 1 }}>
          <span>2 JAN – NOV</span>
          <span>ON TIME</span>
        </div>
        <div style={{ fontSize: 15, lineHeight: 1, opacity: 0.75 }}>STAND BACK · A YEAR IS ARRIVING</div>
      </Board>
      <h1 className="wrap-set" style={headline(58, { top: 290, lineHeight: 0.98, animationDelay: "200ms" })}>
        A year of
        <br />
        showing up.
      </h1>
      <p className="wrap-set" style={note({ top: 412, fontSize: 20, animationDelay: "350ms" })}>{`${data.total} events across London, counted.`}</p>
      {/* Looks like a button for mouse and touch (the viewer catches the click
          through data-wrap-next). Keyboard and screen reader users get the
          viewer's own Next slide button, so this stays out of their way. */}
      <span
        data-wrap-next=""
        aria-hidden="true"
        className="wrap-set"
        style={{ cursor: "pointer", border: 0, font: "inherit", position: "absolute", left: 36, top: 468, display: "inline-flex", alignItems: "center", gap: 14, background: T.navy, color: T.cream, borderRadius: 5, padding: "11px 18px 9px", boxShadow: "inset 0 0 0 3px #1E3A8A, inset 0 0 0 4.5px #F8F6F0, 0 3px 0 rgba(0,0,0,0.25)", fontWeight: 700, fontSize: 18, letterSpacing: "0.06em", textTransform: "uppercase", animationDelay: "500ms" }}
      >
        Touch in to start
        <Arrow />
      </span>
    </TileFrame>
  );
}

export function BigNumber({ data, ...frame }: P) {
  const stations = TUBE_STATIONS;
  const count = data.total;
  const extra = count - stations;
  const line = extra > 0 ? "One tile per Tube station. Then you kept going." : `${stations - count} stations short of every stop on the Tube.`;
  // One small tile per event: the first 272 are blue, one for each Tube station, the rest orange.
  const cells = useMemo(() => {
    const rand = seeded(11);
    return Array.from({ length: Math.max(count, stations) }, (_, i) => {
      const isEvent = i < count;
      const isStation = i < stations;
      if (isStation && isEvent) return rand() < 0.18 ? "#2A4BA8" : rand() < 0.08 ? "#172E6E" : "#1E3A8A";
      if (isEvent) return rand() < 0.25 ? "#F08A33" : "#E8741E";
      return "#DCD3BB";
    });
  }, [count, stations]);
  return (
    <TileFrame {...frame} label={`${count} events, one tile each, against the Tube's ${stations} stations. ${line}`} band={{ text: "OUT-STOPPED", colour: "#B2521A", grout: "#7A3510" }} line={{ name: "OVERGROUND", colour: LINE.overground, ink: "#121212" }} seed={3}>
      <div aria-hidden="true" style={{ position: "absolute", left: 49, top: 156, padding: 2, background: "#9E927A", display: "grid", gridTemplateColumns: "repeat(22, 18px)", gap: 2, boxShadow: "0 2px 0 rgba(0,0,0,0.15)" }}>
        {cells.map((bg, i) => (
          <div key={i} className="wrap-lay" style={{ width: 18, height: 18, background: bg, boxShadow: "inset 1px 1px 0 rgba(255,255,255,0.25), inset -1px -1px 0 rgba(0,0,0,0.15)", animationDelay: `${Math.round(i * 3.2)}ms` }} />
        ))}
      </div>
      <Plate delayMs={1400} style={{ left: 49, right: 49, top: 440, padding: "15px 20px 13px" }}>
        <div style={{ display: "flex", justifyContent: "center", gap: 22, fontWeight: 700, fontSize: 19, lineHeight: 1, letterSpacing: "0.04em", textTransform: "uppercase", whiteSpace: "nowrap" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <span style={{ width: 14, height: 14, background: T.navy, display: "inline-block" }} />
            {`${stations} stations`}
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "#B2521A" }}>
            <span style={{ width: 14, height: 14, background: "#E8741E", display: "inline-block" }} />
            {extra > 0 ? `${extra} more events` : `${count} events`}
          </span>
        </div>
        <div style={{ marginTop: 8, textAlign: "center", fontWeight: 600, fontSize: 16, lineHeight: 1.25, color: T.ink, textWrap: "balance" } as React.CSSProperties}>{line}</div>
      </Plate>
    </TileFrame>
  );
}

const MIX_COLOURS: Record<EventType | "other", string> = {
  meetups: LINE.central,
  talks: LINE.victoria,
  workshops: LINE.district,
  socials: LINE.overground,
  conferences: LINE.elizabeth,
  hackathons: LINE.circle,
  other: LINE.jubilee,
};

type Roundel = { name: string; count: number; colour: string };

/** Where each roundel sits: the biggest on the left, the rest in two rows of three. */
function layout(rows: Roundel[]) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  const size = (count: number) => Math.max(56, Math.round(152 * Math.sqrt(count / max)));
  const cols = [252, 370, 470];
  return rows.slice(0, 7).map((row, i) => {
    const d = size(row.count);
    const spot = i === 0 ? { cx: 100, cy: 128, label: 0 } : i < 4 ? { cx: cols[i - 1] ?? 0, cy: 68, label: 130 } : { cx: cols[i - 4] ?? 0, cy: 196, label: 237 };
    return { ...row, d, ...spot };
  });
}

export function Mix({ data, ...frame }: P) {
  const rows: Roundel[] = sortedMix(data).map(([type, count]) => ({ name: TYPE_LABELS[type], count, colour: MIX_COLOURS[type] }));
  const other = otherCount(data);
  if (other > 0) rows.push({ name: "Other", count: other, colour: MIX_COLOURS.other });
  const placed = layout(rows);
  const top = rows[0];
  const title = `Mostly ${(top?.name ?? "events").toLowerCase()}.`;
  const changeHere = rows.length > 1 ? `Change here for ${rows.slice(0, 3).map((r) => r.name.toLowerCase()).reduce((acc, n, i, all) => (i === 0 ? n : i === all.length - 1 ? `${acc} and ${n}` : `${acc}, ${n}`), "")}.` : "Change here for all lines.";
  return (
    <TileFrame {...frame} label={`Events by type: ${rows.map((r) => `${r.name} ${r.count}`).join(", ")}.`} band={{ text: "YOUR LINES", colour: LINE.metropolitan, grout: "#5E0034" }} line={{ name: "METROPOLITAN", colour: LINE.metropolitan }} seed={5}>
      <h2 className="wrap-set" style={headline(Math.max(26, Math.min(42, Math.floor(440 / (title.length * 0.74)))), { top: 148, whiteSpace: "nowrap" })}>{title}</h2>
      <p className="wrap-set" style={note({ top: 194, fontSize: 19, animationDelay: "150ms" })}>{data.mixNote ?? ""}</p>
      <svg aria-hidden="true" width="540" height="258" viewBox="0 0 540 258" style={{ position: "absolute", left: 0, top: 226, overflow: "visible" }}>
        {placed.map((r, i) => {
          const R = r.d / 2;
          const t = Math.max(7, Math.round(r.d * 0.14));
          const bh = Math.max(22, Math.round(r.d * 0.3));
          const bw = Math.round(r.d * 1.04);
          const fs = Math.round(bh * 0.72);
          const lfs = i === 0 ? 17 : 13;
          return (
            <g key={r.name} className="wrap-fade" style={{ animationDelay: `${200 + i * 130}ms` }}>
              <circle cx={r.cx} cy={r.cy} r={R} fill={T.black} />
              <circle cx={r.cx} cy={r.cy} r={R - 2.5} fill={r.colour} />
              <circle cx={r.cx} cy={r.cy} r={R - 2.5 - t} fill={T.black} />
              <circle cx={r.cx} cy={r.cy} r={R - 5 - t} fill={T.cream} />
              <rect x={r.cx - bw / 2} y={r.cy - bh / 2} width={bw} height={bh} rx="3" fill={T.navy} stroke={T.black} strokeWidth="2.5" />
              <text x={r.cx} y={r.cy + fs * 0.36} textAnchor="middle" fontSize={fs} fontFamily={F.hammer} fill="#ffffff">{r.count}</text>
              <text x={r.cx} y={(i === 0 ? r.cy + R + 5 : r.label) + lfs * 0.85} textAnchor="middle" fontSize={lfs} fontWeight="700" letterSpacing={i === 0 ? 1.7 : 0.65} fontFamily={F.sans} fill={T.navy}>{r.name.toUpperCase()}</text>
            </g>
          );
        })}
      </svg>
      <Sign delayMs={1400}>{changeHere}</Sign>
    </TileFrame>
  );
}
