"use client";
import { UI, useT } from "./lang";

export function Disclaimer() {
  const t = useT();
  return <p role="note">{t(UI.disclaimer)}</p>;
}
