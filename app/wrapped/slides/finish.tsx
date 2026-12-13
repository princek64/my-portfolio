"use client";

import { BUILT_LINKS, numberWord, type WrapData } from "../data";
import { F, LINE, T, type SlideProps } from "./parts";
import { Plate, Sign, TileFrame, headline, note } from "./tile";

type P = SlideProps & { data: WrapData };

const mono = (size: number, extra: React.CSSProperties = {}): React.CSSProperties => ({ fontFamily: F.mono, fontSize: size, fontWeight: 700, letterSpacing: "0.12em", ...extra });

export function Wildcard({ data, ...frame }: P) {
  return (
    <TileFrame {...frame} label={`The wildcard. Good service on all lines. Minor detour reported: ${data.wildcard} Passengers say it was worth it.`} band={{ text: "WILDCARD", colour: LINE.piccadilly, grout: "#001F52" }} line={{ name: "PICCADILLY", colour: LINE.piccadilly }} seed={21}>
      <div style={{ position: "absolute", left: 44, right: 44, top: 158, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div aria-hidden="true" className="wrap-board-drop" style={{ width: "100%", background: "#fbfbf8", border: "6px solid #c9ccd1", borderRadius: 6, boxShadow: "0 3px 0 rgba(0,0,0,0.2), 0 18px 30px -16px rgba(0,0,0,0.6)", overflow: "hidden", color: "#1a1a1a" }}>
          <div style={{ background: LINE.piccadilly, color: "#ffffff", padding: "11px 18px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontWeight: 700, fontSize: 20, letterSpacing: "0.04em", textTransform: "uppercase" }}>Service update</span>
            <span style={mono(12, { letterSpacing: "0.14em" })}>ALL LINES</span>
          </div>
          <div style={{ padding: "16px 20px 20px", display: "flex", flexDirection: "column", gap: 9, fontFamily: F.marker }}>
            <p className="wrap-write" style={{ margin: 0, fontSize: 21, lineHeight: 1.2, color: "#1f4fbf", animationDelay: "600ms" }}>Good service on all lines.</p>
            <p className="wrap-write" style={{ margin: 0, fontSize: 21, lineHeight: 1.2, color: "#1f4fbf", animationDelay: "1200ms" }}>Minor detour reported:</p>
            <p className="wrap-write" style={{ margin: 0, fontSize: 32, lineHeight: 1.1, color: "#d4232a", animationDelay: "1800ms" }}>{data.wildcard}</p>
            <p className="wrap-write" style={{ margin: 0, fontSize: 19, lineHeight: 1.2, color: "#1a1a1a", animationDelay: "2500ms" }}>Passengers say it was worth it.</p>
          </div>
        </div>
        <div aria-hidden="true" style={{ width: "78%", display: "flex", justifyContent: "space-between" }}>
          <div style={{ width: 10, height: 38, background: "#8a8f96", transform: "skewX(12deg)" }} />
          <div style={{ width: 10, height: 38, background: "#8a8f96", transform: "skewX(-12deg)" }} />
        </div>
      </div>
      <Sign delayMs={1400}>Saw it. Said yes. Sorted.</Sign>
    </TileFrame>
  );
}

export function Ticket({ data, ...frame }: P) {
  const t = data.traveller;
  return (
    <TileFrame {...frame} label={`Your traveller type: ${t.name}. ${t.line}`} band={{ text: "TRAVELLER", colour: LINE.district, grout: "#004A19" }} line={{ name: "DISTRICT", colour: LINE.district }} seed={25}>
      <div aria-hidden="true" style={{ position: "absolute", left: 36, right: 36, top: 148, height: 16, background: "#050505", borderRadius: 10, boxShadow: "0 3px 0 rgba(0,0,0,0.25)" }} />
      <div aria-hidden="true" style={{ position: "absolute", left: 50, right: 50, top: 156, height: 246, overflow: "hidden" }}>
        <div className="wrap-issue" style={{ position: "relative", backgroundColor: "#F3EAD6", backgroundImage: "repeating-linear-gradient(135deg, rgba(0,120,42,0.07) 0 2px, transparent 2px 7px)", borderRadius: "0 0 10px 10px", color: "#1a1a1a", boxShadow: "0 16px 24px -16px rgba(0,0,0,0.6)" }}>
          <div style={{ background: LINE.district, color: "#ffffff", padding: "9px 16px", display: "flex", justifyContent: "space-between", ...mono(11) }}>
            <span>TRAVELCARD · ADULT</span>
            <span>No. 2026-0001</span>
          </div>
          <div style={{ padding: "12px 16px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
            <span style={{ ...mono(11), color: "#4a4a4a" }}>TYPE</span>
            <span style={{ marginTop: -6, fontFamily: F.hammer, fontSize: 34, lineHeight: 1, textTransform: "uppercase", color: "#121212" }}>{t.name}</span>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, borderTop: "1.5px dashed #b9ad94", paddingTop: 9, ...mono(11, { letterSpacing: 0, fontWeight: 500 }), lineHeight: 1.35 }}>
              {[["VALID", "ZONES 1–6"], ["FROM", "01 JAN 26"], ["TO", "30 NOV 26"]].map(([k, v]) => (
                <div key={k} style={{ display: "flex", flexDirection: "column" }}>
                  <span style={{ color: "#5a5a5a" }}>{k}</span>
                  <span style={{ fontWeight: 700 }}>{v}</span>
                </div>
              ))}
            </div>
            <span style={{ alignSelf: "flex-start", transform: "rotate(-2deg)", ...mono(12, { letterSpacing: "0.08em" }), color: "#B3141B", border: "2px solid #B3141B", borderRadius: 4, padding: "5px 8px" }}>{t.issued}</span>
          </div>
        </div>
      </div>
      <p className="wrap-set" style={note({ top: 414, left: 44, right: 44, fontSize: 19, animationDelay: "1300ms" })}>{t.line}</p>
      <Sign delayMs={1500}>Please have your ticket ready.</Sign>
    </TileFrame>
  );
}

export function Built({ data, ...frame }: P) {
  const names = data.built.filter((n) => n.trim()).slice(0, 7);
  const row = 40;
  const span = Math.max(0, names.length - 1) * row;
  const linkStyle: React.CSSProperties = { color: "inherit", textDecoration: "underline", textDecorationThickness: 2, textUnderlineOffset: 4 };
  return (
    <TileFrame {...frame} label={`What it all built: ${names.join(", ")}.`} band={{ text: "BUILT", colour: LINE.bakerloo, grout: "#6F3E03" }} line={{ name: "BAKERLOO", colour: LINE.bakerloo }} seed={29} interactive>
      <Plate className="" style={{ left: 36, right: 36, top: 150, overflow: "hidden", color: "#1a1a1a" }}>
        <div style={{ background: LINE.bakerloo, color: "#ffffff", margin: "7.5px 7.5px 0", padding: "9px 14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontFamily: F.hammer, fontSize: 18, letterSpacing: "0.02em" }}>What it all built.</span>
          <span style={mono(11)}>{`${numberWord(names.length).toUpperCase()} NEW STATIONS`}</span>
        </div>
        <div style={{ position: "relative", padding: "12px 20px 10px 22px" }}>
          <div className="wrap-draw-y" aria-hidden="true" style={{ position: "absolute", left: 39, top: 32, width: 10, height: span, background: LINE.bakerloo, boxShadow: `0 0 0 2px ${T.black}` }} />
          <div aria-hidden="true" style={{ position: "absolute", left: 39, top: 32 + span, width: 10, height: 26, backgroundImage: `repeating-linear-gradient(180deg, ${LINE.bakerloo} 0 6px, transparent 6px 11px)` }} />
          {names.map((name, i) => {
            const end = i === names.length - 1;
            const href = BUILT_LINKS[name];
            const text: React.CSSProperties = { fontSize: end ? 21 : 19, fontWeight: end ? 700 : 600, lineHeight: 1.1, letterSpacing: "0.01em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0, color: T.navy };
            return (
              <div key={`${name}-${i}`} className="wrap-slide-in" style={{ position: "relative", display: "flex", alignItems: "center", gap: 10, height: row, animationDelay: `${600 + i * 130}ms` }}>
                <div aria-hidden="true" style={{ position: "relative", width: 44, height: 40, flexShrink: 0 }}>
                  {end ? (
                    <div style={{ position: "absolute", left: 11, top: 9, width: 22, height: 22, boxSizing: "border-box", borderRadius: "50%", background: T.cream, border: `5px solid ${T.black}` }} />
                  ) : (
                    <div style={{ position: "absolute", left: 27, top: 15, width: 13, height: 10, background: LINE.bakerloo, boxShadow: `0 0 0 1.5px ${T.black}` }} />
                  )}
                </div>
                {href ? (
                  <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener" style={{ ...text, ...linkStyle }}>
                    {name}
                  </a>
                ) : (
                  <span style={text}>{name}</span>
                )}
                {end && <span style={{ marginLeft: "auto", ...mono(10, { letterSpacing: "0.1em" }), color: T.cream, background: T.navy, padding: "4px 7px", whiteSpace: "nowrap" }}>NOW OPEN</span>}
              </div>
            );
          })}
          <div style={{ display: "flex", alignItems: "center", height: 26 }}>
            <div style={{ width: 44, flexShrink: 0 }} />
            <span style={{ ...mono(11, { letterSpacing: "0.1em" }), color: "#5a5a5a" }}>UNDER CONSTRUCTION · 2027</span>
          </div>
        </div>
      </Plate>
    </TileFrame>
  );
}

const ALL_LINES = [LINE.central, LINE.overground, LINE.victoria, LINE.elizabeth, LINE.piccadilly, LINE.district, LINE.bakerloo];

export function End({ data: _data, ...frame }: P) {
  return (
    <TileFrame {...frame} label="End of the line. Thanks for riding along. See you in 2027. Find your next event at londondesignguide.co.uk." band={{ text: "TERMINUS", stripe: ALL_LINES }} line={{ name: "ALL LINES", colour: T.black }} seed={31} interactive>
      <div aria-hidden="true" className="wrap-board-on" style={{ position: "absolute", left: 30, right: 30, top: 150, background: "#050505", border: "2px solid #2c2c2c", borderRadius: 10, boxShadow: "inset 0 0 0 6px #0b0b0b, 0 3px 0 rgba(0,0,0,0.25), 0 14px 24px -14px rgba(0,0,0,0.6)", padding: "14px 18px", display: "flex", flexDirection: "column", gap: 9, fontFamily: F.dots, fontWeight: 900, color: "#FFB31A", textShadow: "0 0 9px rgba(255,179,26,0.5)" }}>
        <div style={{ fontSize: 22, lineHeight: 1 }}>THIS TRAIN TERMINATES AT 2027</div>
        <div className="wrap-blink" style={{ fontSize: 22, lineHeight: 1 }}>ALL CHANGE · ALL CHANGE</div>
      </div>
      <h2 className="wrap-set" style={headline(46, { top: 256, animationDelay: "400ms" })}>
        End of
        <br />
        the line.
      </h2>
      <p className="wrap-set" style={note({ top: 358, fontSize: 19, animationDelay: "550ms" })}>Thanks for riding along. See you in 2027.</p>
      <a href="https://www.londondesignguide.co.uk/" target="_blank" rel="noopener" className="wrap-set" style={{ position: "absolute", left: 36, right: 36, top: 398, display: "block", textDecoration: "none", background: T.navy, color: T.cream, borderRadius: 8, boxShadow: "inset 0 0 0 3px #1E3A8A, inset 0 0 0 5px #F8F6F0, 0 3px 0 rgba(0,0,0,0.25)", padding: "12px 20px 10px", animationDelay: "800ms" }}>
        <div style={{ fontWeight: 700, fontSize: 12, letterSpacing: "0.14em", textTransform: "uppercase", opacity: 0.85 }}>Find your next event</div>
        <div style={{ fontFamily: F.hammer, fontSize: 22, lineHeight: 1.15, marginTop: 3 }}>londondesignguide.co.uk</div>
      </a>
      <a href="https://pixelprince.dev/lanyard-archive" target="_blank" rel="noopener" className="wrap-set" style={{ position: "absolute", left: 36, right: 36, top: 470, display: "block", textDecoration: "none", background: T.cream, color: T.navy, borderRadius: 8, boxShadow: "inset 0 0 0 5px #F8F6F0, inset 0 0 0 7px #1E3A8A, 0 3px 0 rgba(0,0,0,0.18)", padding: "12px 20px 10px", animationDelay: "950ms" }}>
        <div style={{ fontWeight: 700, fontSize: 12, letterSpacing: "0.14em", textTransform: "uppercase", color: "#4a4a4a" }}>Collected along the way</div>
        <div style={{ fontFamily: F.hammer, fontSize: 19, lineHeight: 1.15, marginTop: 3 }}>pixelprince.dev/lanyard-archive</div>
      </a>
    </TileFrame>
  );
}
