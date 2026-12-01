"use client";

import { MONTHS, daysIn, type WrapData } from "../data";
import { Board, F, LINE, T, type SlideProps } from "./parts";
import { Sign, TileFrame, headline, note } from "./tile";

type P = SlideProps & { data: WrapData };

export function Gap({ data, ...frame }: P) {
  const months = MONTHS.slice(0, 11);
  let a = Math.max(0, months.indexOf(data.gap.from as (typeof months)[number]));
  let b = Math.max(0, months.indexOf(data.gap.to as (typeof months)[number]));
  if (b < a) [a, b] = [b, a];
  const short = (i: number) => (months[i] ?? "").slice(0, 3);
  const range = a === b ? short(a) : `${short(a)} – ${short(b)}`;
  const count = data.gap.count;
  const countText = count === 0 ? "no events" : count === 1 ? "1 event" : `${count} events`;
  const title = `${range}: ${countText}.`;
  const size = Math.max(24, Math.min(42, Math.floor(440 / (title.length * 0.74))));
  return (
    <TileFrame {...frame} label={`Your year as a platform: a gap from ${range} with ${countText}, then events every month after.`} band={{ text: "MIND THE GAP", colour: LINE.jubilee, grout: "#6E7377", size: 40 }} line={{ name: "JUBILEE", colour: LINE.jubilee, ink: "#121212" }} seed={9}>
      <h2 className="wrap-set" style={headline(size, { top: 148, whiteSpace: "nowrap" })}>{title}</h2>
      <p className="wrap-set" style={note({ top: 194, fontSize: 19, animationDelay: "150ms" })}>Then you never stopped.</p>
      <div aria-hidden="true" style={{ position: "absolute", left: 40, right: 40, top: 290, height: 130, display: "grid", gridTemplateColumns: "repeat(11, minmax(0, 1fr))", gap: 4, alignItems: "end" }}>
        {months.map((month, i) => {
          const gap = i >= a && i <= b;
          return (
            <div key={month} className="wrap-grow" style={{ height: gap ? 30 : 122, display: "flex", flexDirection: "column", boxShadow: `0 0 0 2px ${T.black}`, animationDelay: `${250 + i * 70}ms` }}>
              <div style={gap ? { height: 8, backgroundImage: "repeating-linear-gradient(135deg, #FFD300 0 6px, #141414 6px 12px)" } : { height: 10, backgroundColor: "#FFD300", backgroundImage: "radial-gradient(#C9A100 1.6px, transparent 2px)", backgroundSize: "6px 6px" }} />
              <div style={gap ? { flexGrow: 1, background: "#050505" } : { flexGrow: 1, backgroundColor: T.navy, backgroundImage: "linear-gradient(135deg, rgba(255,255,255,0.22) 0, rgba(255,255,255,0) 45%), linear-gradient(90deg, #9FB0E0 1.5px, transparent 1.5px), linear-gradient(#9FB0E0 1.5px, transparent 1.5px)", backgroundSize: "100% 100%, 12px 12px, 12px 12px" }} />
            </div>
          );
        })}
      </div>
      <div aria-hidden="true" style={{ position: "absolute", left: 40, right: 40, top: 430, display: "grid", gridTemplateColumns: "repeat(11, minmax(0, 1fr))", gap: 4 }}>
        {months.map((month, i) => (
          <span key={month} style={{ textAlign: "center", fontWeight: 700, fontSize: 14, lineHeight: 1, padding: "4px 0 3px", borderRadius: 3, boxShadow: "inset 0 0 0 1.5px #1E3A8A", background: i >= a && i <= b ? "#FFD300" : T.cream, color: T.navy }}>
            {month[0]}
          </span>
        ))}
      </div>
      <Sign>Mind the gap between train and platform.</Sign>
    </TileFrame>
  );
}

export function Busiest({ data, ...frame }: P) {
  const { month, count, highlights } = data.busiest;
  const days = daysIn(month);
  const perDay = (count / days).toFixed(1);
  const line = count >= days ? `${count} events in ${days} days. More events than days, and no delays.` : `${count} events in ${days} days. Peak service, no delays.`;
  const calling = highlights.map((h) => h.trim().toUpperCase()).filter(Boolean).join(" · ");
  return (
    <TileFrame {...frame} label={`Busiest month: ${month}, ${count} events, ${perDay} a day. ${calling ? `Calling at ${calling}.` : ""}`} band={{ text: "RUSH HOUR", colour: LINE.victoria, grout: "#00638A" }} line={{ name: "VICTORIA", colour: LINE.victoria }} seed={13}>
      <Board style={{ left: 30, right: 30, top: 150, padding: "16px 18px 14px", gap: 11 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, lineHeight: 1, opacity: 0.8 }}>
          <span>PLATFORM 4</span>
          <span>BUSIEST MONTH</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 38, lineHeight: 1 }}>
          <span>{`1 ${month.toUpperCase()}`}</span>
          <span>{count}</span>
        </div>
        <div style={{ overflow: "hidden", whiteSpace: "nowrap", fontSize: 18, lineHeight: 1, borderTop: "1px dashed #3a2a00", borderBottom: "1px dashed #3a2a00", padding: "9px 0" }}>
          <div className="wrap-calling" style={{ display: "inline-flex" }}>
            <span style={{ paddingRight: 40 }}>{`CALLING AT: ${calling}`}</span>
            <span style={{ paddingRight: 40 }}>{`CALLING AT: ${calling}`}</span>
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, lineHeight: 1 }}>
          <span>{`2 ${perDay} A DAY`}</span>
          <span>ON TIME</span>
        </div>
      </Board>
      <h2 className="wrap-set" style={headline(34, { top: 356, lineHeight: 1.05, animationDelay: "500ms" })}>
        {month}
        <br />
        was rush hour.
      </h2>
      <p className="wrap-set" style={note({ top: 436, fontSize: 19, animationDelay: "700ms" })}>{line}</p>
    </TileFrame>
  );
}

export function Communities({ data, ...frame }: P) {
  const stops = data.communities.filter((c) => c.name.trim()).slice(0, 5);
  const top = stops[0];
  const name = top?.name ?? "Your top community";
  const size = Math.max(26, Math.min(44, Math.floor(440 / (name.length * 0.74))));
  return (
    <TileFrame {...frame} label={`Your most frequent stop: ${top?.name ?? "none yet"}. ${stops.map((s) => `${s.name} ${s.count}`).join(", ")}.`} band={{ text: "REGULARS", colour: LINE.elizabeth, grout: "#3F2E73" }} line={{ name: "ELIZABETH", colour: LINE.elizabeth }} seed={17}>
      <p className="wrap-set" style={{ position: "absolute", left: 36, right: 36, top: 146, margin: 0, fontWeight: 700, fontSize: 13, letterSpacing: "0.14em", textTransform: "uppercase", color: "#3F2E73" }}>Your most frequent stop</p>
      <h2 className="wrap-set" style={headline(size, { top: 168, whiteSpace: "nowrap", animationDelay: "100ms" })}>{name}</h2>
      <p className="wrap-set" style={note({ top: 218, fontSize: 18, animationDelay: "150ms" })}>{top ? `${top.count} visits. You could have asked for a season ticket.` : ""}</p>
      <div style={{ position: "absolute", left: 36, right: 36, top: 262, background: T.cream, borderRadius: 8, boxShadow: "inset 0 0 0 5px #F8F6F0, inset 0 0 0 7.5px #1E3A8A, 0 3px 0 rgba(0,0,0,0.18), 0 14px 24px -14px rgba(0,0,0,0.5)", padding: "18px 24px 14px" }}>
        <div role="list" aria-label="Your top communities" style={{ position: "relative", display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="wrap-draw-y" aria-hidden="true" style={{ position: "absolute", left: 13, top: 18, bottom: 18, width: 10, background: LINE.elizabeth, boxShadow: `0 0 0 2px ${T.black}` }} />
          {stops.map((stop, i) => {
            const first = i === 0;
            const dot = first ? 30 : 22;
            return (
              <div key={`${stop.name}-${i}`} role="listitem" className="wrap-slide-in" style={{ position: "relative", display: "grid", gridTemplateColumns: "36px minmax(0, 1fr) auto", alignItems: "center", columnGap: 14, minHeight: first ? 48 : 40, animationDelay: `${500 + i * 140}ms` }}>
                <div aria-hidden="true" style={{ justifySelf: "center", width: dot, height: dot, borderRadius: "50%", background: T.cream, boxSizing: "border-box", border: `${first ? 7 : 5}px solid ${T.black}`, boxShadow: "0 0 0 3px #F8F6F0" }} />
                <span style={{ fontWeight: first ? 700 : 600, fontSize: first ? 24 : 20, lineHeight: 1.1, letterSpacing: "0.01em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{stop.name}</span>
                <span style={{ fontFamily: F.hammer, fontSize: first ? 20 : 17, lineHeight: 1, background: T.cream, borderRadius: 4, boxShadow: "inset 0 0 0 2px #1E3A8A", padding: "4px 8px 3px", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{`×${stop.count}`}</span>
              </div>
            );
          })}
        </div>
      </div>
    </TileFrame>
  );
}
