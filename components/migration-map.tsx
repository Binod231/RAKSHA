"use client";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { DISTRICTS, PROVINCES, type ProvinceId } from "@/lib/districts";
import { centroid } from "@/lib/geo";
import { byProvince, ranks, type DistrictCount, type Metric, type Period } from "@/lib/migration";
import { DISTRICT_PATHS, MAP_SIZE, PROVINCE_PATHS, type Box } from "@/lib/nepal-map";
import { digits, fmt } from "@/lib/format";
import { useLang } from "./lang";

/**
 * Interactive map: labour approvals by district and province, from DoFE's monthly reports and the Ministry of Labour's
 * annual report.
 * - Hover or tap a district: it lifts out of the map with a label pinned to it (name, count, men and women, rank).
 * - Province view: tap a province to zoom into its districts.
 * - Pulsing points mark the busiest districts; dashed lines leave towards abroad.
 * - When nobody is using it, the map tours the busiest districts. It pauses on hover, touch or keyboard focus, only
 *   runs while on screen, and is off when the phone asks for reduced motion.
 * - Keyboard: arrow keys move through the districts by rank, Enter zooms into the province, Escape goes back.
 *   A screen reader hears each choice, and the table under the map has every number.
 */
type Data = { periods: Period[]; period: string | null; districts: DistrictCount[] };
const DIST = new Map(DISTRICTS.map((d) => [d.id, d]));
const PROV = new Map(PROVINCES.map((p) => [p.id, p]));
const CENTRE: Record<string, [number, number]> = Object.fromEntries([
  ...DISTRICTS.map((d) => [d.id, centroid(DISTRICT_PATHS[d.id].d)]),
  ...PROVINCES.map((p) => [p.id, centroid(PROVINCE_PATHS[p.id].d)]),
]);
/** Where the flight lines leave the map: the top right, towards the Gulf and Malaysia. */
const ABROAD: [number, number] = [MAP_SIZE.width + 20, -10];
const TOUR_MS = 2800;
const IDLE_MS = 4000;

/** Navy for few, brand blue in the middle, crimson for the most. Square-root scale, so small districts still differ. */
function colour(v: number, max: number) {
  const t = max > 0 ? Math.sqrt(v / max) : 0;
  const stops: [number, number[]][] = [
    [0, [26, 60, 105]],
    [0.5, [58, 116, 196]],
    [1, [215, 38, 61]],
  ];
  for (let i = 1; i < stops.length; i++) {
    const [a, ca] = stops[i - 1];
    const [b, cb] = stops[i];
    if (t <= b) {
      const u = (t - a) / (b - a);
      return `rgb(${ca.map((c, j) => Math.round(c + (cb[j] - c) * u)).join(" ")})`;
    }
  }
  return "rgb(215 38 61)";
}

/** Scale and offset that fit a box into the drawing, with a little margin. */
function fit(box: Box | null) {
  if (!box) return { s: 1, tx: 0, ty: 0 };
  const [x0, y0, x1, y1] = box;
  const pad = 16;
  const s = Math.min((MAP_SIZE.width - 2 * pad) / (x1 - x0), (MAP_SIZE.height - 2 * pad) / (y1 - y0), 4);
  return { s, tx: (MAP_SIZE.width - s * (x1 - x0)) / 2 - s * x0, ty: (MAP_SIZE.height - s * (y1 - y0)) / 2 - s * y0 };
}

const reduceQuery = "(prefers-reduced-motion: reduce)";
function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(reduceQuery);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(reduceQuery).matches,
    () => false,
  );
}

/** Counts up to the target in about a second; jumps straight there when motion is reduced. */
function useCountUp(target: number, reduce: boolean) {
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduce) {
      from.current = target;
      // jumping to the new value is a direct response to the prop, not a cascade
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setValue(target);
      return;
    }
    const start = from.current;
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const u = Math.min(1, (t - t0) / 1000);
      setValue(Math.round(start + (target - start) * (1 - (1 - u) ** 3)));
      if (u < 1) raf = requestAnimationFrame(step);
      else from.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, reduce]);
  return value;
}

export function MigrationMap() {
  const { lang } = useLang();
  const ne = lang === "ne";
  const reduce = useReducedMotion();
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [periodKey, setPeriodKey] = useState<string | null>(null);
  const [metric, setMetric] = useState<Metric>("all");
  const [view, setView] = useState<"district" | "province">("district");
  const [zoom, setZoom] = useState<ProvinceId | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [tour, setTour] = useState<string | null>(null);
  const [onScreen, setOnScreen] = useState(false);
  const box = useRef<HTMLElement>(null);
  const lastUse = useRef(0);
  const pointerIn = useRef(false);

  useEffect(() => {
    let live = true;
    fetch(`/api/migration${periodKey ? `?period=${encodeURIComponent(periodKey)}` : ""}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: Data) => live && setData(d))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [periodKey]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const used = useCallback(() => {
    lastUse.current = Date.now();
    setTour(null);
  }, []);

  const period = data?.periods.find((p) => p.key === data.period) ?? null;
  const key = metric === "new" ? "new_total" : "all_total";
  const rows = useMemo(() => new Map((data?.districts ?? []).map((r) => [r.district, r])), [data]);
  const provTotals = useMemo(() => byProvince(data?.districts ?? []), [data]);
  const distValues = useMemo(() => Object.fromEntries([...rows].map(([id, r]) => [id, r[key]])), [rows, key]);
  const provValues = useMemo(
    () => Object.fromEntries(PROVINCES.map((p) => [p.id, provTotals[p.id][key]])) as Record<string, number>,
    [provTotals, key],
  );
  const distRank = useMemo(() => ranks(distValues), [distValues]);
  const provRank = useMemo(() => ranks(provValues), [provValues]);
  const maxDist = Math.max(0, ...Object.values(distValues));
  const maxProv = Math.max(0, ...Object.values(provValues));
  const total = (metric === "new" ? period?.total_new : period?.total_all) ?? 0;
  const shown = useCountUp(total, reduce);

  // What the arrow keys and the tour move through: provinces, or the districts in view, busiest first.
  const order = useMemo(() => {
    if (view === "province" && !zoom) return [...PROVINCES.map((p) => p.id)].sort((a, b) => provValues[b] - provValues[a]);
    return DISTRICTS.filter((d) => !zoom || d.province === zoom)
      .map((d) => d.id)
      .sort((a, b) => (distValues[b] ?? 0) - (distValues[a] ?? 0));
  }, [view, zoom, distValues, provValues]);

  // The tour: one of the busiest places every few seconds, only when idle and on screen.
  useEffect(() => {
    if (reduce || !onScreen || !data || picked) return;
    const top = order.slice(0, 10);
    let i = -1;
    const id = setInterval(() => {
      if (pointerIn.current || Date.now() - lastUse.current < IDLE_MS || document.hidden) return;
      i = (i + 1) % top.length;
      setTour(top[i]);
    }, TOUR_MS);
    return () => clearInterval(id);
  }, [reduce, onScreen, data, picked, order]);

  const focus = hover ?? picked ?? tour;
  const isDistrict = !!focus && DIST.has(focus);
  const info = useMemo(() => {
    if (!focus) return null;
    if (DIST.has(focus) && rows.has(focus)) {
      const d = DIST.get(focus)!;
      const r = rows.get(focus)!;
      return {
        title: ne ? d.ne : d.en,
        sub: ne ? `${PROV.get(d.province)!.ne} प्रदेश` : `${PROV.get(d.province)!.en} Province`,
        value: r[key],
        male: metric === "new" ? r.new_male : r.all_male,
        female: metric === "new" ? r.new_female : r.all_female,
        rank: ne ? `७७ जिल्लामध्ये ${digits(distRank[focus], lang)} औं` : `Rank ${distRank[focus]} of 77 districts`,
      };
    }
    if (PROV.has(focus as ProvinceId)) {
      const p = PROV.get(focus as ProvinceId)!;
      const t = provTotals[p.id];
      return {
        title: ne ? `${p.ne} प्रदेश` : `${p.en} Province`,
        sub: ne ? "प्रदेश थिचेर जिल्ला हेर्नुहोस्" : "Tap to see its districts",
        value: t[key],
        male: metric === "new" ? t.new_male : t.all_male,
        female: metric === "new" ? t.new_female : t.all_female,
        rank: ne ? `७ प्रदेशमध्ये ${digits(provRank[p.id], lang)} औं` : `Rank ${provRank[p.id]} of 7 provinces`,
      };
    }
    return null;
  }, [focus, rows, provTotals, key, metric, ne, lang, distRank, provRank]);

  const { s, tx, ty } = fit(zoom ? PROVINCE_PATHS[zoom].box : null);
  const toScreen = (p: [number, number]) => [p[0] * s + tx, p[1] * s + ty] as const;

  const choose = (id: string) => {
    used();
    setPicked((cur) => (cur === id ? null : id));
  };
  const zoomInto = (pid: ProvinceId) => {
    used();
    setView("district");
    setZoom(pid);
    setPicked(null);
    setHover(null);
  };
  const reset = () => {
    used();
    setZoom(null);
    setPicked(null);
  };

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    if (!order.length) return;
    const i = picked ? order.indexOf(picked) : -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      used();
      setPicked(order[(i + 1) % order.length]);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      used();
      setPicked(order[(i - 1 + order.length) % order.length]);
    } else if (e.key === "Enter" && picked) {
      e.preventDefault();
      const pid = (DIST.get(picked)?.province ?? picked) as ProvinceId;
      if (!zoom && PROV.has(pid)) zoomInto(pid);
    } else if (e.key === "Escape") {
      reset();
    }
  }

  // The 77 districts (or 7 provinces) only change with the data, the count, the view or the zoom, not with the
  // highlight, so the tour does not redraw them.
  const base = useMemo(() => {
    if (view === "province" && !zoom) {
      return PROVINCES.map((pr) => (
        <path
          key={pr.id}
          d={PROVINCE_PATHS[pr.id].d}
          fill={colour(provValues[pr.id] ?? 0, maxProv)}
          stroke="#0a2347"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
          className="cursor-pointer transition-[fill] duration-500"
          data-id={pr.id}
        />
      ));
    }
    return DISTRICTS.map((d) => (
      <path
        key={d.id}
        d={DISTRICT_PATHS[d.id].d}
        fill={colour(distValues[d.id] ?? 0, maxDist)}
        opacity={zoom && d.province !== zoom ? 0.16 : 1}
        stroke="#0a2347"
        strokeWidth={0.7}
        vectorEffect="non-scaling-stroke"
        className="cursor-pointer transition-[fill,opacity] duration-500"
        data-id={zoom && d.province !== zoom ? undefined : d.id}
      />
    ));
  }, [view, zoom, provValues, maxProv, distValues, maxDist]);

  const hotspots = useMemo(() => {
    const top = order.filter((id) => DIST.has(id)).slice(0, zoom ? 5 : 8);
    return top.map((id) => ({ id, c: CENTRE[id], r: 1.6 + 4 * Math.sqrt((distValues[id] ?? 0) / (maxDist || 1)) }));
  }, [order, zoom, distValues, maxDist]);

  // Pointer handling on the whole drawing: which district or province is under the pointer.
  const idAt = (t: EventTarget | null) => (t instanceof SVGElement ? t.getAttribute("data-id") : null);

  const announce = picked && info ? `${info.title}, ${info.sub}: ${fmt(info.value, lang)}. ${info.rank}.` : "";
  const [fx, fy] = focus && CENTRE[focus] ? toScreen(CENTRE[focus]) : [0, 0];
  const left = (fx / MAP_SIZE.width) * 100;
  const top = (fy / MAP_SIZE.height) * 100;
  const flip = left > 48;

  if (failed) {
    return (
      <div className="flex min-h-[420px] items-center justify-center rounded-3xl border border-white/10 bg-white/5 p-6 text-center text-blue-100">
        {ne ? "नक्साको तथ्यांक अहिले लोड हुन सकेन।" : "The map data could not be loaded right now."}
      </div>
    );
  }

  return (
    <section
      ref={box}
      aria-labelledby="map-title"
      className="relative rounded-3xl border border-white/12 bg-[#0b2649]/80 p-4 text-white shadow-lift sm:p-5"
      data-testid="migration-map"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="map-title" className="text-base font-bold leading-snug sm:text-lg">
            {ne ? "कुन जिल्लाबाट कति जना विदेश काम गर्न गए?" : "How many went abroad for work, by district?"}
          </h2>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
            <span className="text-3xl font-extrabold leading-none tracking-tight text-white tabular-nums sm:text-4xl" data-testid="map-total">
              {fmt(shown, lang)}
            </span>
            <span className="text-xs text-blue-200 sm:text-sm">
              {metric === "new" ? (ne ? "पहिलो पटकको श्रम स्वीकृति" : "first-time labour approvals") : ne ? "श्रम स्वीकृति" : "labour approvals"}
              {period ? ` · ${ne ? period.label_ne : period.label_en}` : ""}
            </span>
          </p>
          <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-blue-300">
            {ne ? "७७ जिल्ला · ७ प्रदेश" : "77 districts · 7 provinces"}
          </p>
        </div>
        <div className="flex shrink-0 rounded-full border border-white/15 bg-white/5 p-1 text-xs font-bold" role="group" aria-label={ne ? "नक्सा" : "Map view"}>
          {(["district", "province"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v && !(v === "province" && zoom)}
              onClick={() => {
                used();
                setView(v);
                setZoom(null);
                setPicked(null);
              }}
              className={`min-h-9 rounded-full px-3.5 ${view === v ? "bg-white/20 text-white" : "text-blue-200 hover:text-white"}`}
            >
              {v === "district" ? (ne ? "जिल्ला" : "Districts") : ne ? "प्रदेश" : "Provinces"}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        {data && data.periods.length > 1 && (
          <label className="flex items-center gap-1.5">
            <span className="text-blue-200">{ne ? "अवधि" : "Period"}</span>
            <select
              value={data.period ?? ""}
              onChange={(e) => {
                used();
                setPeriodKey(e.target.value);
              }}
              className="min-h-9 rounded-lg border border-white/15 bg-[#12305a] px-2 font-semibold text-white"
            >
              {data.periods.map((p) => (
                <option key={p.key} value={p.key}>
                  {ne ? p.label_ne : p.label_en}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="flex rounded-lg border border-white/15 bg-white/5 p-0.5 font-bold" role="group" aria-label={ne ? "गणना" : "Count"}>
          {(["all", "new"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={metric === m}
              onClick={() => {
                used();
                setMetric(m);
              }}
              className={`min-h-8 rounded-md px-2.5 ${metric === m ? "bg-white/20 text-white" : "text-blue-200 hover:text-white"}`}
            >
              {m === "all" ? (ne ? "सबै" : "All") : ne ? "पहिलो पटक" : "First time"}
            </button>
          ))}
        </div>
        {zoom && (
          <button
            type="button"
            onClick={reset}
            className="min-h-9 rounded-lg border border-white/15 bg-white/5 px-3 font-bold text-white hover:bg-white/15"
          >
            {ne ? `← सम्पूर्ण नेपाल` : "← All of Nepal"}
          </button>
        )}
      </div>

      <div
        className="relative mt-2 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
        tabIndex={0}
        role="group"
        aria-roledescription={ne ? "नक्सा" : "map"}
        aria-label={
          ne
            ? "जिल्ला अनुसार श्रम स्वीकृतिको नक्सा। दायाँ वा बायाँ तीरले जिल्ला बदल्नुहोस्, इन्टरले प्रदेशमा जानुहोस्, इस्केपले फर्कनुहोस्।"
            : "Map of labour approvals by district. Use the arrow keys to move between places, Enter to zoom into the province, Escape to go back."
        }
        onKeyDown={onKey}
        onFocus={used}
        onPointerEnter={() => {
          pointerIn.current = true;
          setTour(null);
        }}
        onPointerLeave={() => {
          pointerIn.current = false;
          lastUse.current = Date.now();
          setHover(null);
        }}
      >
        {!data ? (
          <div className="aspect-[640/330] w-full animate-pulse rounded-2xl bg-white/5" aria-hidden="true" />
        ) : (
          <svg
            viewBox={`0 0 ${MAP_SIZE.width} ${MAP_SIZE.height}`}
            className="block h-auto w-full touch-manipulation select-none overflow-hidden rounded-2xl"
            aria-hidden="true"
            onPointerMove={(e) => {
              if (e.pointerType !== "mouse") return;
              const id = idAt(e.target);
              if (id !== hover) setHover(id);
            }}
            onClick={(e) => {
              const id = idAt(e.target);
              if (!id) return;
              if (view === "province" && !zoom && PROV.has(id as ProvinceId)) zoomInto(id as ProvinceId);
              else choose(id);
            }}
          >
            <defs>
              <filter id="map-glow" x="-50%" y="-50%" width="200%" height="200%">
                <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#000" floodOpacity="0.45" />
                <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="#ff8da0" floodOpacity="0.55" />
              </filter>
            </defs>
            <g style={{ transform: `translate(${tx}px, ${ty}px) scale(${s})`, transformOrigin: "0 0", transition: "transform 500ms cubic-bezier(.2,.8,.2,1)" }}>
              {base}
              {/* province borders */}
              {PROVINCES.map((pr) => (
                <path
                  key={`b-${pr.id}`}
                  d={PROVINCE_PATHS[pr.id].d}
                  fill="none"
                  stroke="#e8f0fa"
                  strokeOpacity={zoom && pr.id !== zoom ? 0.12 : 0.5}
                  strokeWidth={1.2}
                  vectorEffect="non-scaling-stroke"
                  pointerEvents="none"
                />
              ))}
              {/* flight lines from the busiest districts, leaving towards abroad */}
              {!zoom &&
                hotspots.slice(0, 5).map(({ id, c }) => (
                  <path
                    key={`f-${id}`}
                    d={`M${c[0]} ${c[1]} Q${(c[0] + ABROAD[0]) / 2} ${Math.min(c[1], ABROAD[1]) - 40} ${ABROAD[0]} ${ABROAD[1]}`}
                    fill="none"
                    stroke={focus === id ? "#ffc2cc" : "#e8f0fa"}
                    strokeOpacity={focus === id ? 0.9 : 0.28}
                    strokeWidth={focus === id ? 1.6 : 1}
                    strokeDasharray="4 6"
                    vectorEffect="non-scaling-stroke"
                    className="map-flow"
                    pointerEvents="none"
                  />
                ))}
              {/* the chosen place, lifted out of the map */}
              {focus && (isDistrict ? DISTRICT_PATHS[focus] : PROVINCE_PATHS[focus]) && (
                <path
                  key={`lift-${focus}`}
                  d={(isDistrict ? DISTRICT_PATHS[focus] : PROVINCE_PATHS[focus]).d}
                  fill="#e23a55"
                  stroke="#ffffff"
                  strokeWidth={1.8}
                  vectorEffect="non-scaling-stroke"
                  filter="url(#map-glow)"
                  pointerEvents="none"
                  className="map-lift"
                  style={{ transformOrigin: `${CENTRE[focus][0]}px ${CENTRE[focus][1]}px` }}
                />
              )}
              {/* pulsing points on the busiest districts */}
              {hotspots.map(({ id, c, r }) => (
                <g key={`h-${id}`} pointerEvents="none">
                  <circle cx={c[0]} cy={c[1]} r={r / s} fill="none" stroke="#ffd7de" strokeWidth={1} vectorEffect="non-scaling-stroke" className="map-pulse" />
                  <circle cx={c[0]} cy={c[1]} r={Math.max(1.4, r * 0.45) / s} fill="#ffe4e9" />
                </g>
              ))}
              {focus && CENTRE[focus] && <circle cx={CENTRE[focus][0]} cy={CENTRE[focus][1]} r={3 / s} fill="#ffffff" pointerEvents="none" />}
            </g>
          </svg>
        )}

        {/* label pinned to the chosen place (tablets and computers) */}
        {info && data && (
          <div
            className="pointer-events-none absolute z-10 hidden w-52 sm:block"
            style={{
              left: `${left}%`,
              top: `${Math.min(80, Math.max(16, top))}%`,
              transform: `translate(${flip ? "calc(-100% - 14px)" : "14px"}, -50%)`,
              transition: reduce ? undefined : "left 450ms cubic-bezier(.2,.8,.2,1), top 450ms cubic-bezier(.2,.8,.2,1)",
            }}
            aria-hidden="true"
            data-testid="map-label"
          >
            <div className="rounded-xl border border-white/70 bg-white/95 p-3 text-slate-900 shadow-lift">
              <p className="text-sm font-bold leading-tight text-blue-950">{info.title}</p>
              <p className="text-[11px] text-slate-500">{info.sub}</p>
              <p className="mt-1.5 text-2xl font-extrabold leading-none text-[#b5232f] tabular-nums">{fmt(info.value, lang)}</p>
              <p className="mt-1 text-xs text-slate-700">
                {ne ? `पुरुष ${fmt(info.male, lang)} · महिला ${fmt(info.female, lang)}` : `Men ${fmt(info.male, lang)} · Women ${fmt(info.female, lang)}`}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-slate-500">{info.rank}</p>
            </div>
          </div>
        )}
      </div>

      {/* phones: the same details under the map, since a pinned label would cover it */}
      <div className="mt-2 min-h-[64px] rounded-xl border border-white/10 bg-white/5 px-3 py-2 sm:hidden" aria-hidden="true">
        {info ? (
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{info.title}</p>
              <p className="truncate text-[11px] text-blue-200">
                {info.sub} · {info.rank}
              </p>
            </div>
            <p className="shrink-0 text-xl font-extrabold tabular-nums text-[#ff8da0]">{fmt(info.value, lang)}</p>
          </div>
        ) : (
          <p className="py-2 text-xs text-blue-200">{ne ? "नक्सामा जिल्ला थिच्नुहोस्।" : "Tap a district on the map."}</p>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      {data && (
        <>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-blue-200">
            <span className="flex items-center gap-1.5" aria-hidden="true">
              {ne ? "कम" : "Fewer"}
              <span className="h-2 w-28 rounded-full bg-[linear-gradient(90deg,rgb(26_60_105),rgb(58_116_196),rgb(215_38_61))]" />
              {ne ? "धेरै" : "More"}
            </span>
            <label className="flex items-center gap-1.5">
              <span>{ne ? "जिल्ला छान्नुहोस्" : "Choose a district"}</span>
              <select
                value={picked && DIST.has(picked) ? picked : ""}
                onChange={(e) => {
                  const id = e.target.value || null;
                  used();
                  if (id) {
                    setView("district");
                    setZoom(DIST.get(id)!.province);
                  }
                  setPicked(id);
                }}
                className="min-h-8 max-w-[11rem] rounded-md border border-white/15 bg-[#12305a] px-1.5 text-white"
              >
                <option value="">{ne ? "— सबै —" : "— all —"}</option>
                {PROVINCES.map((p) => (
                  <optgroup key={p.id} label={ne ? p.ne : p.en}>
                    {DISTRICTS.filter((d) => d.province === p.id).map((d) => (
                      <option key={d.id} value={d.id}>
                        {ne ? d.ne : d.en}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
          </div>

          <p className="mt-2 text-[11px] leading-relaxed text-blue-200/90">
            {ne
              ? "श्रम स्वीकृतिको संख्या, मानिसको होइन। भारतमा काम गर्न स्वीकृति चाहिँदैन, त्यसैले भारत जानेहरू यसमा छैनन्।"
              : "Counts labour approvals, not people. Work in India needs no approval, so it is not included."}{" "}
            {period && (
              <>
                {ne ? "स्रोत:" : "Source:"}{" "}
                <a href={period.source_url} target="_blank" rel="noreferrer" className="font-semibold text-white underline underline-offset-2">
                  {period.kind === "month" ? (ne ? "वैदेशिक रोजगार विभागको मासिक प्रतिवेदन" : "DoFE monthly report") : ne ? "श्रम मन्त्रालयको वार्षिक प्रतिवेदन" : "Ministry of Labour annual report"}
                </a>
                {period.end_date ? (ne ? ` (${digits(period.end_date, lang)} सम्म)` : ` (to ${period.end_date})`) : ""}
              </>
            )}
          </p>

          <details className="mt-2 text-xs">
            <summary className="cursor-pointer font-semibold text-blue-100 hover:text-white">
              {ne ? "सबै जिल्लाको तालिका" : "Table of all districts"}
            </summary>
            <div className="mt-2 max-h-64 overflow-auto rounded-lg border border-white/10">
              <table className="w-full text-left">
                <caption className="sr-only">{ne ? "जिल्ला अनुसार श्रम स्वीकृति" : "Labour approvals by district"}</caption>
                <thead className="sticky top-0 bg-[#12305a] text-blue-200">
                  <tr>
                    <th className="px-2 py-1.5">#</th>
                    <th className="px-2 py-1.5">{ne ? "जिल्ला" : "District"}</th>
                    <th className="px-2 py-1.5 text-right">{ne ? "जम्मा" : "Total"}</th>
                    <th className="px-2 py-1.5 text-right">{ne ? "महिला" : "Women"}</th>
                  </tr>
                </thead>
                <tbody>
                  {[...rows.values()]
                    .sort((a, b) => b[key] - a[key])
                    .map((r, i) => {
                      const d = DIST.get(r.district);
                      return (
                        <tr key={r.district} className="border-t border-white/5">
                          <td className="px-2 py-1 text-blue-300">{digits(i + 1, lang)}</td>
                          <td className="px-2 py-1">{d ? (ne ? d.ne : d.en) : r.district}</td>
                          <td className="px-2 py-1 text-right font-semibold">{fmt(r[key], lang)}</td>
                          <td className="px-2 py-1 text-right text-blue-200">{fmt(metric === "new" ? r.new_female : r.all_female, lang)}</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}
