"use client";

import { useMemo, useState } from "react";

type Format = "css" | "tailwind" | "swiftui" | "android" | "json";

const formats: { key: Format; label: string }[] = [
  { key: "css", label: "CSS" },
  { key: "tailwind", label: "Tailwind" },
  { key: "swiftui", label: "SwiftUI" },
  { key: "android", label: "Android" },
  { key: "json", label: "JSON" },
];

const space = [
  [1, 4],
  [2, 8],
  [3, 12],
  [4, 16],
  [6, 24],
  [8, 32],
  [12, 48],
  [16, 64],
] as const;

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#47a3f3]";

const camel = (name: string) =>
  name.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());
const pascal = (name: string) => {
  const c = camel(name);
  return c[0].toUpperCase() + c.slice(1);
};

function generate(format: Format, colors: [string, string][]): string {
  switch (format) {
    case "css":
      return [
        ":root {",
        ...colors.map(([n, v]) => `  --pp-${n}: ${v};`),
        ...space.map(([n, v]) => `  --pp-space-${n}: ${v}px;`),
        "}",
      ].join("\n");
    case "tailwind":
      return [
        "// tailwind.config.js, theme.extend",
        "colors: {",
        ...colors.map(([n, v]) => `  ${n.includes("-") ? `"${n}"` : n}: "${v}",`),
        "},",
        "spacing: {",
        ...space.map(([n, v]) => `  ${n}: "${v}px",`),
        "},",
      ].join("\n");
    case "swiftui":
      return [
        "extension Color {",
        ...colors.map(([n, v]) => `  static let pp${pascal(n)} = Color(hex: 0x${v.slice(1).toUpperCase()})`),
        "}",
        "",
        "enum Space {",
        ...space.map(([n, v]) => `  static let s${n}: CGFloat = ${v}`),
        "}",
      ].join("\n");
    case "android":
      return [
        "<resources>",
        ...colors.map(([n, v]) => `  <color name="pp_${n.replace(/-/g, "_")}">${v.toUpperCase()}</color>`),
        ...space.map(([n, v]) => `  <dimen name="pp_space_${n}">${v}dp</dimen>`),
        "</resources>",
      ].join("\n");
    case "json": {
      const out = {
        color: Object.fromEntries(colors.map(([n, v]) => [n, { $value: v, $type: "color" }])),
        space: Object.fromEntries(space.map(([n, v]) => [String(n), { $value: `${v}px`, $type: "dimension" }])),
      };
      return JSON.stringify(out, null, 2);
    }
  }
}

export function TokensDemo() {
  const [format, setFormat] = useState<Format>("css");
  const [indigo, setIndigo] = useState("#6366f1");
  const [status, setStatus] = useState("");

  const colors: [string, string][] = useMemo(
    () => [
      ["ink", "#111827"],
      ["indigo", indigo],
      ["indigo-light", "#818cf8"],
      ["mist", "#9ca3af"],
      ["smoke", "#f3f4f6"],
      ["white", "#ffffff"],
      ["page", "#fafafa"],
    ],
    [indigo]
  );
  const code = useMemo(() => generate(format, colors), [format, colors]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setStatus("Copied");
    } catch {
      setStatus("Couldn't copy. Select the text instead.");
    }
    window.setTimeout(() => setStatus(""), 2200);
  }

  return (
    <div>
      <ul className="flex flex-wrap gap-3" aria-label="Colour tokens">
        {colors.map(([name, value]) => (
          <li key={name} className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300">
            <span
              aria-hidden="true"
              className="h-5 w-5 rounded-md border border-neutral-300 dark:border-neutral-600"
              style={{ background: value }}
            />
            {name}
          </li>
        ))}
      </ul>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-neutral-700 dark:text-neutral-300">
          Change <code className="font-mono text-xs">indigo</code>
          <input
            type="color"
            value={indigo}
            onChange={(e) => setIndigo(e.target.value)}
            className={`h-8 w-10 cursor-pointer rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent p-0.5 ${FOCUS}`}
          />
        </label>
        <button
          type="button"
          onClick={() => setIndigo("#6366f1")}
          className={`text-xs text-neutral-600 dark:text-neutral-300 underline underline-offset-2 hover:text-neutral-900 dark:hover:text-white ${FOCUS}`}
        >
          Reset
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Output format" className="flex flex-wrap rounded-lg border border-neutral-300 dark:border-neutral-700 p-0.5">
          {formats.map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={format === f.key}
              onClick={() => setFormat(f.key)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${FOCUS} ${
                format === f.key
                  ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                  : "text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <span aria-live="polite" className="text-xs text-neutral-600 dark:text-neutral-300">
            {status}
          </span>
          <button
            type="button"
            onClick={copy}
            className={`rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-1 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors ${FOCUS}`}
          >
            Copy
          </button>
        </div>
      </div>

      <pre
        tabIndex={0}
        aria-label={`Design tokens as ${formats.find((f) => f.key === format)?.label}`}
        className={`mt-3 max-h-72 overflow-auto rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 p-3 text-xs leading-relaxed text-neutral-800 dark:text-neutral-200 font-mono ${FOCUS}`}
      >
        {code}
      </pre>
    </div>
  );
}
