"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useLang } from "./lang";

export const TEXT_SIZES = [100, 118, 136] as const;
type Ctx = { size: 0 | 1 | 2; setSize: (s: 0 | 1 | 2) => void; simple: boolean; setSimple: (v: boolean) => void };
const Display = createContext<Ctx>({ size: 0, setSize: () => {}, simple: false, setSimple: () => {} });

/** Text size and "simple view", remembered on this device. Text size scales every rem-based size on the site, on top of the smaller base used on phones (see `--device-scale` in globals.css). */
export function DisplayProvider({ children }: { children: ReactNode }) {
  const [size, setSizeState] = useState<0 | 1 | 2>(0);
  const [simple, setSimpleState] = useState(false);
  useEffect(() => {
    const s = Number(localStorage.getItem("raksha.size"));
    // Reading localStorage must happen after mount to match the server render.
    /* eslint-disable react-hooks/set-state-in-effect */
    if (s === 1 || s === 2) setSizeState(s);
    setSimpleState(localStorage.getItem("raksha.simple") === "1");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);
  useEffect(() => {
    document.documentElement.style.setProperty("--text-scale", String(TEXT_SIZES[size] / 100));
  }, [size]);
  const setSize = useCallback((s: 0 | 1 | 2) => {
    setSizeState(s);
    localStorage.setItem("raksha.size", String(s));
  }, []);
  const setSimple = useCallback((v: boolean) => {
    setSimpleState(v);
    localStorage.setItem("raksha.simple", v ? "1" : "0");
  }, []);
  return <Display.Provider value={{ size, setSize, simple, setSimple }}>{children}</Display.Provider>;
}

export const useDisplay = () => useContext(Display);

/** A small strip with the three text sizes and the simple-view switch. */
export function DisplayBar({ showSimple = false }: { showSimple?: boolean }) {
  const { lang } = useLang();
  const ne = lang === "ne";
  const { size, setSize, simple, setSimple } = useDisplay();
  const sizeLabels = ne ? ["सानो", "ठूलो", "धेरै ठूलो"] : ["Normal", "Large", "Largest"];
  return (
    <div
      className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 print:hidden"
      role="group"
      aria-label={ne ? "देखिने तरिका" : "Display"}
      data-testid="display-bar"
    >
      <div className="flex items-center gap-1.5" role="group" aria-label={ne ? "अक्षरको आकार" : "Text size"}>
        <span className="text-sm font-semibold text-slate-700">{ne ? "अक्षर" : "Text"}</span>
        {([0, 1, 2] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSize(s)}
            aria-pressed={size === s}
            aria-label={sizeLabels[s]}
            className={`min-h-11 min-w-11 rounded-lg border px-2.5 font-bold ${
              size === s ? "border-blue-900 bg-blue-900 text-white" : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
            }`}
            style={{ fontSize: `${[0.9, 1.1, 1.35][s]}rem` }}
          >
            A
          </button>
        ))}
      </div>
      {showSimple && (
        <button
          type="button"
          role="switch"
          aria-checked={simple}
          onClick={() => setSimple(!simple)}
          className={`min-h-11 rounded-lg border px-3.5 text-sm font-bold ${
            simple ? "border-blue-900 bg-blue-900 text-white" : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
          }`}
        >
          {ne ? "सजिलो हेराइ" : "Simple view"}: {simple ? (ne ? "खुला" : "On") : ne ? "बन्द" : "Off"}
        </button>
      )}
    </div>
  );
}
