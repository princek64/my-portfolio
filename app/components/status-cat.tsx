/**
 * A small drawn tabby, drawn to look like my cat, beside the status line. The
 * tail swishes, the eyes blink and the head tilts now and then (see .ic-* in
 * global.css); point at it and it hops. It's decoration, so it's hidden from
 * screen readers and takes no focus.
 *
 * The outline is the text colour, so it reads on light and dark. The fur, stripes
 * and white bib keep their own greys.
 */
const FUR = "#9d9d9d";
const STRIPE = "#2c2c2c";
const EAR = "#dcdcdc";

const HEAD =
  "M7.6 11.4 L7.9 2.6 L14 6.4 C15.3 6.1 16.7 6.1 18 6.4 L24.1 2.6 L24.4 11.4 C25.2 12.3 25.4 13.4 25.2 14.4 C24.5 18.2 20.9 20.7 16 20.7 C11.1 20.7 7.5 18.2 6.8 14.4 C6.6 13.4 6.8 12.3 7.6 11.4Z";
const BODY =
  "M8.2 28.8 C7.6 23.3 10.6 19.6 16 19.6 C21.4 19.6 24.4 23.3 23.8 28.8 C23.7 30 22.6 30.4 21.5 30.4 L10.5 30.4 C9.4 30.4 8.3 30 8.2 28.8Z";
const TAIL = "M23 28 C29.4 28.8 30.6 21.8 27.2 18.6";

export function StatusCat({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`status-cat inline-flex size-7 shrink-0 ${className}`}>
      <svg viewBox="0 0 32 32" className="ic size-full overflow-visible text-neutral-900 dark:text-neutral-200">
        <g className="ic-tail">
          <path d={TAIL} fill="none" stroke="currentColor" strokeWidth="4.4" strokeLinecap="round" />
          <path d={TAIL} fill="none" stroke={FUR} strokeWidth="2.2" strokeLinecap="round" />
        </g>

        <path d={BODY} fill="currentColor" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
        <path d={BODY} fill={FUR} />
        <ellipse cx="16" cy="25.8" rx="3.5" ry="4.4" fill="#fff" />

        <g className="ic-head">
          <path d={HEAD} fill="currentColor" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
          <path d={HEAD} fill={FUR} />
          <path d="M9.4 9.6 L9.5 5.4 L12.5 7.4Z M22.6 9.6 L22.5 5.4 L19.5 7.4Z" fill={EAR} />
          <path
            d="M14.3 7.3 L14.6 9.8 M16 6.8 L16 10 M17.7 7.3 L17.4 9.8 M7.9 13.2 L10.3 13.7 M8 15.6 L10.4 15.4 M24.1 13.2 L21.7 13.7 M24 15.6 L21.6 15.4"
            stroke={STRIPE}
            strokeWidth="1.1"
            strokeLinecap="round"
            fill="none"
          />
          <ellipse cx="16" cy="17" rx="3.8" ry="2.5" fill="#fff" />
          <g className="ic-eyes">
            <ellipse cx="12.2" cy="13.4" rx="1.8" ry="2.1" fill="#1d1d1d" />
            <ellipse cx="19.8" cy="13.4" rx="1.8" ry="2.1" fill="#1d1d1d" />
            <circle cx="12.8" cy="12.6" r="0.6" fill="#fff" />
            <circle cx="20.4" cy="12.6" r="0.6" fill="#fff" />
          </g>
          <path d="M15 15.4 h2 l-1 1.2Z" fill={STRIPE} />
          <path
            d="M16 16.6 v.8 M16 17.4 q-1.1 1 -2.2 .2 M16 17.4 q1.1 1 2.2 .2"
            stroke={STRIPE}
            strokeWidth="0.6"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M12 17.6 L5.6 16.8 M12 18.4 L5.9 19.6 M20 17.6 L26.4 16.8 M20 18.4 L26.1 19.6"
            stroke="currentColor"
            strokeWidth="0.5"
            strokeLinecap="round"
            opacity="0.75"
            fill="none"
          />
        </g>
      </svg>
    </span>
  );
}
