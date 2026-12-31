import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ShelfPot } from "./shelf-pot";

// The shelf at the top of the home page: me, three projects and a pot. Everything on it is a link.
// It's wider than the page's column. The sizes are in app/global.css, as shares of the shelf's own width.

const PHONE = "(max-width: 640px) 23vw, 108px";

function Thing({ href, name, what, className = "", children }: { href: string; name: string; what: string; className?: string; children: ReactNode }) {
  const body = (
    <>
      <span className="shelf-thing">{children}</span>
      <span className="shelf-tag">
        <b className="block font-medium text-neutral-900 group-hover:underline dark:text-white">{name}</b> {what}
      </span>
    </>
  );
  const look = "group shelf-link focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900 dark:focus-visible:outline-white";
  return (
    <li className={className}>
      {href.startsWith("/") ? (
        <Link href={href} className={look}>
          {body}
        </Link>
      ) : (
        <a href={href} target="_blank" rel="noopener" className={look}>
          {body}
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      )}
    </li>
  );
}

const Phone = ({ src, className = "" }: { src: string; className?: string }) => (
  <Image src={src} alt="" width={802} height={1626} sizes={PHONE} priority className={`shelf-phone ${className}`} />
);

export function Shelf() {
  return (
    <div className="shelf">
      <ul>
        <Thing href="/about" name="Me" what="About">
          <span className="shelf-photo">
            <Image src="/profile.png" alt="" width={400} height={500} sizes="(max-width: 640px) 20vw, 112px" priority className="aspect-[4/5] w-full object-cover" />
          </span>
        </Thing>
        <Thing href="/work/community-christmas-map" name="Community Christmas" what="Case study">
          <span className="shelf-screen">
            <Image src="/work/community-christmas-map/web-visitor.webp" alt="" width={2880} height={1800} sizes="280px" priority className="h-auto w-full" />
          </span>
          <Phone src="/work/community-christmas-map/mobile-christmas-day.png" />
        </Thing>
        <Thing href="/playground#clay" name="A pot, and my cat" what="Playground">
          <ShelfPot />
        </Thing>
        <Thing href="/work/getsociable" name="GetSociable" what="Case study">
          <Phone src="/work/getsociable/home.png" />
        </Thing>
        <Thing href="https://www.londondesignguide.co.uk/" name="London Design Guide" what="Live site" className="shelf-extra">
          <Phone src="/work/london-design-guide/mobile.png" />
        </Thing>
      </ul>
    </div>
  );
}
