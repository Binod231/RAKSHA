"use client";

import { useEffect, useRef, useState, type ComponentType, type CSSProperties, type FocusEvent, type SVGProps } from "react";
import styles from "./feature-bookshelf.module.css";

type Bilingual = { ne: string; en: string };

export type FeatureBook = {
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: Bilingual;
  body: Bilingual;
};

type FeatureBookshelfProps = {
  features: FeatureBook[];
  ne: boolean;
};

const BOOK_COLORS = ["#16416b", "#315e52", "#8d4439", "#866b39", "#3c547b", "#59643d"];

export function FeatureBookshelf({ features, ne }: FeatureBookshelfProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const pointerInside = useRef(false);
  const focusInside = useRef(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (!pointerInside.current && !focusInside.current) {
        setActiveIndex((current) => (current + 1) % features.length);
      }
    }, 3200);
    return () => window.clearInterval(timer);
  }, [features.length]);

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      focusInside.current = false;
    }
  }

  return (
    <div
      className={styles.stage}
      onPointerEnter={() => {
        pointerInside.current = true;
      }}
      onPointerLeave={() => {
        pointerInside.current = false;
      }}
      onFocusCapture={() => {
        focusInside.current = true;
      }}
      onBlurCapture={handleBlur}
    >
      <ul className={styles.shelf} aria-label={ne ? "रक्षाका सुविधाहरू" : "Raksha features"}>
        {features.map((feature, index) => {
          const title = ne ? feature.title.ne : feature.title.en;
          const body = ne ? feature.body.ne : feature.body.en;
          const Icon = feature.Icon;
          const isOpen = activeIndex === index;

          return (
            <li
              key={feature.title.en}
              className={styles.slot}
              data-open={isOpen}
              style={{ "--book-color": BOOK_COLORS[index % BOOK_COLORS.length] } as CSSProperties}
            >
              <button
                type="button"
                className={styles.book}
                aria-label={`${title}. ${body}`}
                aria-expanded={isOpen}
                onPointerEnter={() => setActiveIndex(index)}
                onFocus={() => setActiveIndex(index)}
                onClick={() => setActiveIndex(index)}
              >
                <span className={styles.spine} aria-hidden="true">
                  <span className={styles.spineNumber}>{String(index + 1).padStart(2, "0")}</span>
                  <span className={styles.spineTitle}>{title}</span>
                </span>
                <span className={styles.cover} aria-hidden={!isOpen}>
                  <span className={styles.coverTop}>
                    <span>{ne ? "रक्षा · सुविधा" : "RAKSHA · FEATURE"}</span>
                    <span>{String(index + 1).padStart(2, "0")}</span>
                  </span>
                  <span className={styles.coverArt}>
                    <Icon className={styles.featureIcon} />
                  </span>
                  <span className={styles.coverTitle}>{title}</span>
                  <span className={styles.coverBody}>{body}</span>
                  <span className={styles.coverFooter}>
                    {ne ? "हस्ताक्षरअघि जान्नुहोस्" : "KNOW BEFORE YOU SIGN"}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
        <li className={styles.shelfEdge} aria-hidden="true" />
      </ul>
      <p className={styles.hint}>
        {ne ? "विवरण हेर्न पुस्तकमा छुनुहोस् वा फोकस गर्नुहोस्।" : "Hover, tap, or focus a book to explore."}
      </p>
    </div>
  );
}
