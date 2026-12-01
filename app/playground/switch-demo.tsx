"use client";

import { useState } from "react";

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#47a3f3]";

function Track({
  on,
  pressed = false,
  focused = false,
  disabled = false,
}: {
  on: boolean;
  pressed?: boolean;
  focused?: boolean;
  disabled?: boolean;
}) {
  return (
    <span
      className={`relative block h-8 w-14 shrink-0 rounded-full transition-colors duration-200 motion-reduce:transition-none ${
        on ? "bg-[#47a3f3]" : "bg-neutral-300 dark:bg-neutral-700"
      } ${focused ? "outline outline-2 outline-offset-2 outline-[#47a3f3]" : ""} ${disabled ? "opacity-40" : ""}`}
    >
      <span
        className={`absolute left-1 top-1 block h-6 w-6 rounded-full bg-white shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none ${
          on ? "translate-x-6 origin-right" : "translate-x-0 origin-left"
        } ${pressed ? "scale-x-[1.18]" : ""}`}
      />
    </span>
  );
}

export function SwitchDemo() {
  const [on, setOn] = useState(false);

  return (
    <div>
      <div className="flex items-center gap-4">
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby="switch-label"
          onClick={() => setOn((v) => !v)}
          className={`group rounded-full ${FOCUS}`}
        >
          <span className="block group-active:[&>span>span]:scale-x-[1.18]">
            <Track on={on} />
          </span>
        </button>
        <div id="switch-label" className="text-sm">
          <p className="font-medium text-neutral-900 dark:text-neutral-100">Event reminders</p>
          <p aria-live="polite" className="text-neutral-600 dark:text-neutral-300">
            {on ? "On. We'll nudge you the evening before." : "Off. No nudges."}
          </p>
        </div>
      </div>

      <p className="mt-6 text-xs text-neutral-500 dark:text-neutral-400">The states, side by side</p>
      <ul aria-hidden="true" className="mt-3 flex flex-wrap gap-x-6 gap-y-4">
        {[
          { label: "off", props: { on: false } },
          { label: "on", props: { on: true } },
          { label: "focus", props: { on: false, focused: true } },
          { label: "pressed", props: { on: false, pressed: true } },
          { label: "disabled", props: { on: true, disabled: true } },
        ].map(({ label, props }) => (
          <li key={label} className="flex flex-col items-start gap-2">
            <Track {...props} />
            <span className="text-xs text-neutral-600 dark:text-neutral-300">{label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
