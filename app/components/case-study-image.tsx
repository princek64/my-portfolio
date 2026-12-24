import React from "react";
import Image from "next/image";

interface CaseStudyImageProps {
  src: string;
  alt: string;
  caption?: string;
  plain?: boolean;
  width?: number;
  height?: number;
  /** On a computer, reach 120px past the text on both sides. For screenshots full of small text. */
  wide?: boolean;
  /** A second picture for phones, for wide drawings whose text would be too small to read there. */
  phoneSrc?: string;
  phoneWidth?: number;
  phoneHeight?: number;
}

export function CaseStudyImage({
  src,
  alt,
  caption,
  plain = false,
  width = 1600,
  height = 1000,
  wide = false,
  phoneSrc,
  phoneWidth = 700,
  phoneHeight = 1400,
}: CaseStudyImageProps) {
  return (
    <figure className={wide ? "my-8 lg:-mx-[120px]" : "my-8"}>
      <div
        className={
          plain
            ? "relative overflow-hidden rounded-lg"
            : "relative overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-800"
        }
      >
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          sizes={wide ? "(max-width: 768px) 100vw, (max-width: 1023px) 700px, 880px" : "(max-width: 768px) 100vw, 700px"}
          className={phoneSrc ? "hidden h-auto w-full sm:block" : "w-full h-auto"}
        />
        {phoneSrc && (
          <Image
            src={phoneSrc}
            alt={alt}
            width={phoneWidth}
            height={phoneHeight}
            sizes="(max-width: 639px) 100vw, 1px"
            className="h-auto w-full sm:hidden"
          />
        )}
      </div>
      {caption && (
        <figcaption className="mt-2.5 text-xs font-mono text-neutral-500 dark:text-neutral-400 text-center leading-5">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
