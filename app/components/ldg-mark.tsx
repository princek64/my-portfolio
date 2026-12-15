/**
 * The London Design Guide mark: a rounded square with a small round hole cut out,
 * a little up and to the left of centre. Drawn from its site header, in the text colour, so it
 * follows light and dark mode.
 */
export function LdgMark({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={className}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M5 0h6a5 5 0 0 1 5 5v6a5 5 0 0 1-5 5H5a5 5 0 0 1-5-5V5a5 5 0 0 1 5-5ZM7 4a3 3 0 1 0 0 6 3 3 0 1 0 0-6Z"
      />
    </svg>
  );
}
