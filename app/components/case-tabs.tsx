"use client";

import React, { Children, isValidElement, useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";

// A case study with two views, like a chat and code toggle:
// <CaseTabs><CaseTab label="Design" icon="design">...</CaseTab><CaseTab label="Code" icon="code">...</CaseTab></CaseTabs>
// Props are plain strings: MDX here drops {expressions}.

type TabProps = { label: string; icon?: string; children?: ReactNode };

export function CaseTab({ children }: TabProps) {
  return <>{children}</>;
}

export function Icon({ name }: { name?: string }) {
  if (name === "code") {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5M9 3l-2 10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.5 13.5l.7-3L10.8 3a1.4 1.4 0 012 2l-7.6 7.6-2.7.9z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M9.5 4.5l2 2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#47a3f3]";

export function CaseTabs({ children }: { children: ReactNode }) {
  const tabs = Children.toArray(children).filter(isValidElement) as React.ReactElement<TabProps>[];
  const id = useId();
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  // Open the Code view from a #code link.
  useEffect(() => {
    const wanted = window.location.hash.replace("#", "").toLowerCase();
    const i = tabs.findIndex((t) => t.props.label.toLowerCase() === wanted);
    if (i > 0) setActive(i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function select(i: number) {
    setActive(i);
    try {
      const label = tabs[i].props.label.toLowerCase();
      window.history.replaceState(null, "", i === 0 ? window.location.pathname : `#${label}`);
    } catch {}
  }

  function onKey(e: KeyboardEvent, i: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    select(next);
    refs.current[next]?.focus();
  }

  return (
    <div className="my-8">
      <div
        role="tablist"
        aria-label="Case study view"
        className="inline-flex gap-1 rounded-lg bg-neutral-100 p-1 dark:bg-neutral-800"
      >
        {tabs.map((tab, i) => (
          <button
            key={tab.props.label}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${i}`}
            aria-selected={i === active}
            aria-controls={`${id}-panel-${i}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => select(i)}
            onKeyDown={(e) => onKey(e, i)}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${FOCUS} ${
              i === active
                ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-600 dark:text-white"
                : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white"
            }`}
          >
            <Icon name={tab.props.icon} />
            {tab.props.label}
          </button>
        ))}
      </div>
      {tabs.map((tab, i) => (
        <div
          key={tab.props.label}
          role="tabpanel"
          id={`${id}-panel-${i}`}
          aria-labelledby={`${id}-tab-${i}`}
          hidden={i !== active}
          className="pt-2"
        >
          {tab}
        </div>
      ))}
    </div>
  );
}
