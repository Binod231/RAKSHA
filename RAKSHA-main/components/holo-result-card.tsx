"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { ShieldAlertIcon } from "@/components/icons";
import { LogoMark } from "@/components/logo";
import styles from "./holo-result-card.module.css";

type HoloResultCardProps = {
  ne: boolean;
};

const FLAGS = [
  {
    severity: "high",
    label: { ne: "पासपोर्ट कम्पनीले राख्ने", en: "Company keeps passport" },
    source: "ILO",
  },
  {
    severity: "high",
    label: { ne: "सेवा शुल्क रु ८५,००० (सीमा रु १०,०००)", en: "Service fee NPR 85,000 (limit NPR 10,000)" },
    source: "s. 24, 53",
  },
  {
    severity: "medium",
    label: { ne: "तलबबाट कटौती हुने", en: "Deductions from salary" },
    source: "s. 25",
  },
] as const;

export function HoloResultCard({ ne }: HoloResultCardProps) {
  const [showingBack, setShowingBack] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const lastInteraction = useRef(0);
  const cardStyle = { "--turn": showingBack ? "180deg" : "0deg" } as CSSProperties;

  useEffect(() => {
    lastInteraction.current = Date.now();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (Date.now() - lastInteraction.current >= 4500) setShowingBack((current) => !current);
    }, 9000);
    return () => window.clearInterval(timer);
  }, []);

  function flip() {
    lastInteraction.current = Date.now();
    setShowingBack((current) => !current);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    lastInteraction.current = Date.now();
    event.currentTarget.style.setProperty("--tilt-x", `${-y * 10}deg`);
    event.currentTarget.style.setProperty("--tilt-y", `${x * 12}deg`);
    event.currentTarget.style.setProperty("--shine-x", `${50 + x * 70}%`);
    event.currentTarget.style.setProperty("--shine-y", `${50 + y * 70}%`);
  }

  function resetPointer(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.style.setProperty("--tilt-x", "0deg");
    event.currentTarget.style.setProperty("--tilt-y", "0deg");
    lastInteraction.current = Date.now();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      flip();
    }
  }

  return (
    <div className={styles.scene}>
      <svg className={styles.wire} viewBox="0 0 300 48" aria-hidden="true">
        <path d="M4 3 Q150 45 296 3" fill="none" stroke="#9a9da0" strokeWidth="2" />
      </svg>
      <div className={styles.swing}>
        <div className={styles.clip} aria-hidden="true">
          <span />
        </div>
        <div
          ref={cardRef}
          className={styles.card}
          role="button"
          tabIndex={0}
          aria-pressed={showingBack}
          aria-label={
            showingBack
              ? ne
                ? "कार्डको अगाडिको भाग हेर्न पल्टाउनुहोस्"
                : "Flip to the front of the sample card"
              : ne
                ? "नमुना नतिजा कार्ड। विवरण हेर्न पल्टाउनुहोस्"
                : "Sample result card. Flip to see the details"
          }
          style={cardStyle}
          onClick={flip}
          onKeyDown={handleKeyDown}
          onPointerMove={handlePointerMove}
          onPointerLeave={resetPointer}
        >
          <div className={`${styles.face} ${styles.front}`} aria-hidden={showingBack}>
            <div className={`${styles.faceInner} ${styles.frontInner}`}>
              <div className={styles.topline}>
                <span>{ne ? "नमूना नतिजा" : "SAMPLE RESULT"}</span>
                <div className={styles.stars} aria-hidden="true">
                  {Array.from({ length: 5 }, (_, index) => (
                    <svg key={index} viewBox="0 0 24 24" aria-hidden="true">
                      <path d="m12 2.5 2.9 6 6.6.9-4.8 4.7 1.1 6.6-5.8-3.1-5.8 3.1 1.1-6.6-4.8-4.7 6.6-.9z" />
                    </svg>
                  ))}
                </div>
              </div>

              <div className={styles.titleRow}>
                <div>
                  <h2>{ne ? "हस्ताक्षर नगर्नुहोस्" : "Do not sign"}</h2>
                  <p>{ne ? "काल्पनिक सम्झौता" : "Synthetic contract"}</p>
                </div>
                <span className={styles.flagCount}>{ne ? "१४ झण्डा" : "14 FLAGS"}</span>
              </div>

              <div className={styles.artwork}>
                <div className={styles.aurora} />
                <div className={styles.artLabel}>{ne ? "सम्झौता जाँच" : "CONTRACT CHECK"}</div>
                <div className={styles.artEmblem}>
                  <ShieldAlertIcon />
                </div>
                <p>{ne ? "हस्ताक्षरअघि जाँच्नुहोस्" : "CHECK BEFORE SIGNING"}</p>
              </div>

              <div className={styles.typeBar}>
                <span>{ne ? "वैदेशिक रोजगार" : "FOREIGN EMPLOYMENT"}</span>
                <span>{ne ? "उच्च जोखिम" : "HIGH RISK"}</span>
              </div>

              <div className={styles.signals}>
                {FLAGS.map((flag) => (
                  <div className={styles.signal} key={flag.source}>
                    <div className={styles.signalTop}>
                      <span>{ne ? flag.label.ne : flag.label.en}</span>
                      <b className={flag.severity === "high" ? styles.severe : styles.moderate}>
                        {flag.severity === "high" ? (ne ? "उच्च" : "HIGH") : ne ? "मध्यम" : "MED"}
                      </b>
                    </div>
                    <div className={styles.meter}>
                      <span className={flag.severity === "high" ? styles.highMeter : styles.mediumMeter} />
                    </div>
                  </div>
                ))}
              </div>

              <div className={styles.cardFooter}>
                <span>{ne ? "रक्षा · नमूना" : "RAKSHA · SAMPLE"}</span>
                <span>{ne ? "पल्टाएर हेर्नुहोस्" : "TAP TO FLIP"}</span>
              </div>
            </div>
          </div>

          <div className={`${styles.face} ${styles.back}`} aria-hidden={!showingBack}>
            <div className={`${styles.faceInner} ${styles.backInner}`}>
              <div className={styles.topline}>
                <span>{ne ? "रक्षा · नमूना सेट" : "RAKSHA · SAMPLE SET"}</span>
                <span>{ne ? "पहिलो संस्करण" : "1ST EDITION"}</span>
              </div>

              <div className={styles.emblem}>
                <LogoMark className="h-14 w-14 drop-shadow-sm" />
              </div>

              <div className={styles.rarity}>{ne ? "उच्च जोखिम" : "HIGH RISK"}</div>
              <p className={styles.flavour}>
                {ne
                  ? "रकम तिर्नुअघि सम्झौता र वैदेशिक रोजगार विभागका नियम जाँच्नुहोस्।"
                  : "Check the contract and official rules before paying or signing."}
              </p>

              <ul className={styles.backFlags}>
                {FLAGS.map((flag) => (
                  <li key={flag.source}>
                    <span>{ne ? flag.label.ne : flag.label.en}</span>
                    <small>{ne ? "स्रोत" : "Source"}: {flag.source}</small>
                  </li>
                ))}
              </ul>

              <div className={styles.amount}>
                <p>{ne ? "तिर्न भनिएको रकम: रु १,२५,०००" : "Asked to pay: NPR 125,000"}</p>
                <strong>
                  {ne ? "कम्तीमा रु १,१५,००० तिर्नु पर्दैन" : "At least NPR 115,000 should not be charged"}
                </strong>
              </div>

              <div className={styles.cardFooter}>
                <span>{ne ? "नमूना · कानुनी सल्लाह होइन" : "SAMPLE · NOT LEGAL ADVICE"}</span>
                <span>01 / 03</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
