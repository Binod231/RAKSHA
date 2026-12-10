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
 * - Hover or tap a district: it lifts out of the map, the rest dims, and a small name tag is pinned to it. The full
 *   numbers are in the panel beside the map, so nothing covers the map.
 * - Province view: tap a province to zoom into its districts.
 * - The "busiest" list in the panel highlights a place on the map when hovered and opens it when tapped.
 * - When nobody is using it, the map tours the busiest districts. It pauses on hover, touch or keyboard focus, only
 *   runs while on screen, and is off when the phone asks for reduced motion.
 * - Keyboard: arrow keys move through the places by rank, Enter zooms into the province, Escape goes back.
 *   A screen reader hears each choice, and the table under the map has every number.
 */
type Data = { periods: Period[]; period: string | null; districts: DistrictCount[] };
type Info = { title: string; sub: string; value: number; male: number; female: number; rank: string };
const DIST = new Map(DISTRICTS.map((d) => [d.id, d]));
const PROV = new Map(PROVINCES.map((p) => [p.id, p]));
const CENTRE: Record<string, [number, number]> = Object.fromEntries([
  ...DISTRICTS.map((d) => [d.id, centroid(DISTRICT_PATHS[d.id].d)]),
  ...PROVINCES.map((p) => [p.id, centroid(PROVINCE_PATHS[p.id].d)]),
]);
/** Where the flight lines leave the map: the top right, towards the Gulf and Malaysia. */
const ABROAD: [number, number] = [MAP_SIZE.width + 20, -10];
const TOUR_MS = 3000;
const IDLE_MS = 4000;
const EMPTY = "#16396a";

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
  const pad = 18;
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

/** Counts to the target in under a second; jumps straight there when motion is reduced. */
function useCountUp(target: number, reduce: boolean, ms = 900) {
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
      const u = Math.min(1, (t - t0) / ms);
      const v = Math.round(start + (target - start) * (1 - (1 - u) ** 3));
      from.current = v;
      setValue(v);
      if (u < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, reduce, ms]);
  return value;
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { id: T; text: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="flex rounded-full border border-white/12 bg-white/[0.04] p-1" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={`min-h-8 rounded-full px-3.5 text-xs font-bold transition-colors duration-200 ${
            value === o.id ? "bg-white text-blue-950 shadow-sm" : "text-blue-200 hover:text-white"
          }`}
        >
          {o.text}
        </button>
      ))}
    </div>
  );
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
  const [revealed, setRevealed] = useState(false);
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

  // The first time the map appears, its colours sweep in from west to east.
  useEffect(() => {
    if (!data || revealed) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setRevealed(true)));
    return () => cancelAnimationFrame(id);
  }, [data, revealed]);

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
  const shownTotal = useCountUp(total, reduce, 1100);
  const provinceView = view === "province" && !zoom;

  // What the arrow keys, the tour and the "busiest" list move through, busiest first.
  const order = useMemo(() => {
    if (provinceView) return PROVINCES.map((p) => p.id as string).sort((a, b) => provValues[b] - provValues[a]);
    return DISTRICTS.filter((d) => !zoom || d.province === zoom)
      .map((d) => d.id)
      .sort((a, b) => (distValues[b] ?? 0) - (distValues[a] ?? 0));
  }, [provinceView, zoom, distValues, provValues]);
  const valueOf = (id: string) => (DIST.has(id) ? distValues[id] ?? 0 : provValues[id] ?? 0);

  // The tour: one of the busiest places every few seconds, only when idle and on screen.
  useEffect(() => {
    if (reduce || !onScreen || !data || picked) return;
    const top = order.slice(0, 8);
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
  const nameOf = useCallback(
    (id: string) => {
      const d = DIST.get(id);
      if (d) return ne ? d.ne : d.en;
      const p = PROV.get(id as ProvinceId);
      return p ? (ne ? p.ne : p.en) : id;
    },
    [ne],
  );

  const info: Info | null = useMemo(() => {
    if (focus && DIST.has(focus) && rows.has(focus)) {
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
    const pid = (focus && PROV.has(focus as ProvinceId) ? focus : zoom) as ProvinceId | null;
    if (pid) {
      const p = PROV.get(pid)!;
      const t = provTotals[pid];
      return {
        title: ne ? `${p.ne} प्रदेश` : `${p.en} Province`,
        sub: ne ? `${digits(DISTRICTS.filter((d) => d.province === pid).length, lang)} जिल्ला` : `${DISTRICTS.filter((d) => d.province === pid).length} districts`,
        value: t[key],
        male: metric === "new" ? t.new_male : t.all_male,
        female: metric === "new" ? t.new_female : t.all_female,
        rank: ne ? `७ प्रदेशमध्ये ${digits(provRank[pid], lang)} औं` : `Rank ${provRank[pid]} of 7 provinces`,
      };
    }
    if (!period) return null;
    const all = Object.values(provTotals);
    return {
      title: ne ? "सम्पूर्ण नेपाल" : "All of Nepal",
      sub: ne ? "७७ जिल्ला · ७ प्रदेश" : "77 districts · 7 provinces",
      value: total,
      male: all.reduce((s, t) => s + (metric === "new" ? t.new_male : t.all_male), 0),
      female: all.reduce((s, t) => s + (metric === "new" ? t.new_female : t.all_female), 0),
      rank: ne ? "नक्सामा जिल्ला वा प्रदेश छान्नुहोस्" : "Choose a district or province on the map",
    };
  }, [focus, zoom, rows, provTotals, key, metric, ne, lang, distRank, provRank, period, total]);
  const shownValue = useCountUp(info?.value ?? 0, reduce, 500);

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
  const open = (id: string) => (PROV.has(id as ProvinceId) && provinceView ? zoomInto(id as ProvinceId) : choose(id));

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

  // The districts (or provinces) only change with the data, the count, the view or the zoom, not with the
  // highlight, so hovering and the tour do not redraw them.
  const base = useMemo(() => {
    const sweep = (id: string) => (revealed && !reduce ? `${Math.round((CENTRE[id][0] / MAP_SIZE.width) * 650)}ms` : "0ms");
    if (provinceView) {
      return PROVINCES.map((pr) => (
        <path
          key={pr.id}
          d={PROVINCE_PATHS[pr.id].d}
          fill={revealed ? colour(provValues[pr.id] ?? 0, maxProv) : EMPTY}
          stroke="#0a2347"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
          className="cursor-pointer transition-[fill] duration-700"
          data-id={pr.id}
        />
      ));
    }
    return DISTRICTS.map((d) => (
      <path
        key={d.id}
        d={DISTRICT_PATHS[d.id].d}
        fill={revealed ? colour(distValues[d.id] ?? 0, maxDist) : EMPTY}
        opacity={zoom && d.province !== zoom ? 0.14 : 1}
        stroke="#0a2347"
        strokeWidth={0.7}
        vectorEffect="non-scaling-stroke"
        className="cursor-pointer transition-[fill,opacity] duration-700 ease-out"
        style={{ transitionDelay: sweep(d.id) }}
        data-id={zoom && d.province !== zoom ? undefined : d.id}
      />
    ));
  }, [provinceView, zoom, provValues, maxProv, distValues, maxDist, revealed, reduce]);

  const hotspots = useMemo(() => {
    const top = order.filter((id) => DIST.has(id)).slice(0, zoom ? 4 : 6);
    return top.map((id) => ({ id, c: CENTRE[id], r: 1.6 + 3.6 * Math.sqrt((distValues[id] ?? 0) / (maxDist || 1)) }));
  }, [order, zoom, distValues, maxDist]);

  const idAt = (t: EventTarget | null) => (t instanceof SVGElement ? t.getAttribute("data-id") : null);
  const announce = picked && info ? `${info.title}, ${info.sub}: ${fmt(info.value, lang)}. ${info.rank}.` : "";

  // The name tag sits just above the chosen place and stays inside the map.
  const [fx, fy] = focus && CENTRE[focus] ? toScreen(CENTRE[focus]) : [0, 0];
  const tagLeft = Math.min(90, Math.max(10, (fx / MAP_SIZE.width) * 100));
  const tagTop = (fy / MAP_SIZE.height) * 100;
  const tagBelow = tagTop < 22;
  const top5 = order.slice(0, 5);
  const top5Max = valueOf(top5[0] ?? "") || 1;
  const femaleShare = info && info.value > 0 ? (info.female / info.value) * 100 : 0;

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
      className="relative rounded-[28px] border border-white/10 bg-[#0b2649]/85 p-4 text-white shadow-lift sm:p-6"
      data-testid="migration-map"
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
      {/* header: question on the left, the national total on the right */}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-300">
            {ne ? "वैदेशिक रोजगार · श्रम स्वीकृति" : "Foreign employment · labour approvals"}
          </p>
          <h2 id="map-title" className="mt-1 text-xl font-bold leading-snug sm:text-2xl">
            {ne ? "कुन जिल्लाबाट कति जना विदेश काम गर्न गए?" : "How many went abroad for work, from each district?"}
          </h2>
        </div>
        <div className="text-right">
          <p className="text-4xl font-extrabold leading-none tracking-tight tabular-nums sm:text-5xl" data-testid="map-total">
            {fmt(shownTotal, lang)}
          </p>
          <p className="mt-1 text-xs text-blue-200">
            {metric === "new" ? (ne ? "पहिलो पटकको स्वीकृति" : "first-time approvals") : ne ? "जम्मा स्वीकृति" : "total approvals"}
            {period ? ` · ${ne ? period.label_ne : period.label_en}` : ""}
          </p>
        </div>
      </div>

      {/* one row of controls */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Segmented
          label={ne ? "नक्सा" : "Map view"}
          value={provinceView ? "province" : "district"}
          onChange={(v) => {
            used();
            setView(v);
            setZoom(null);
            setPicked(null);
          }}
          options={[
            { id: "district", text: ne ? "जिल्ला" : "Districts" },
            { id: "province", text: ne ? "प्रदेश" : "Provinces" },
          ]}
        />
        <Segmented
          label={ne ? "गणना" : "Count"}
          value={metric}
          onChange={(m) => {
            used();
            setMetric(m);
          }}
          options={[
            { id: "all", text: ne ? "सबै" : "All" },
            { id: "new", text: ne ? "पहिलो पटक" : "First time" },
          ]}
        />
        {data && data.periods.length > 1 && (
          <select
            aria-label={ne ? "अवधि" : "Period"}
            value={data.period ?? ""}
            onChange={(e) => {
              used();
              setPeriodKey(e.target.value);
            }}
            className="min-h-10 rounded-full border border-white/12 bg-white/[0.04] px-3.5 text-xs font-bold text-white"
          >
            {data.periods.map((p) => (
              <option key={p.key} value={p.key} className="bg-[#12305a]">
                {ne ? p.label_ne : p.label_en}
              </option>
            ))}
          </select>
        )}
          {data && (
            <label className="block">
              <span className="sr-only">{ne ? "जिल्ला खोज्नुहोस्" : "Find a district"}</span>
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
                className="min-h-10 rounded-full border border-white/12 bg-white/[0.04] px-3.5 text-xs font-bold text-white"
              >
                <option value="" className="bg-[#12305a]">{ne ? "जिल्ला खोज्नुहोस्…" : "Find a district…"}</option>
                {PROVINCES.map((p) => (
                  <optgroup key={p.id} label={ne ? p.ne : p.en} className="bg-[#12305a]">
                    {DISTRICTS.filter((d) => d.province === p.id).map((d) => (
                      <option key={d.id} value={d.id}>
                        {ne ? d.ne : d.en}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
          )}
        {zoom && (
          <button
            type="button"
            onClick={reset}
            className="min-h-10 rounded-full border border-white/12 bg-white/[0.04] px-3.5 text-xs font-bold text-white transition-colors hover:bg-white/15"
          >
            {ne ? "← सम्पूर्ण नेपाल" : "← All of Nepal"}
          </button>
        )}
      </div>

      <div className="mt-4 space-y-4">
        {/* the map */}
        <div
          className="relative overflow-hidden rounded-2xl bg-[radial-gradient(120%_90%_at_50%_10%,rgb(37_82_142/0.35),transparent_70%)] outline-none ring-1 ring-white/5 focus-visible:ring-2 focus-visible:ring-blue-300"
          tabIndex={0}
          role="group"
          aria-roledescription={ne ? "नक्सा" : "map"}
          aria-label={
            ne
              ? "जिल्ला अनुसार श्रम स्वीकृतिको नक्सा। दायाँ वा बायाँ तीरले ठाउँ बदल्नुहोस्, इन्टरले प्रदेशमा जानुहोस्, इस्केपले फर्कनुहोस्।"
              : "Map of labour approvals by district. Use the arrow keys to move between places, Enter to zoom into the province, Escape to go back."
          }
          onKeyDown={onKey}
          onFocus={used}
        >
          {!data ? (
            <div className="aspect-[640/330] w-full animate-pulse bg-white/5" aria-hidden="true" />
          ) : (
            <svg
              viewBox={`0 0 ${MAP_SIZE.width} ${MAP_SIZE.height}`}
              className="block h-auto w-full touch-manipulation select-none"
              aria-hidden="true"
              onPointerMove={(e) => {
                if (e.pointerType !== "mouse") return;
                const id = idAt(e.target);
                if (id !== hover) setHover(id);
              }}
              onClick={(e) => {
                const id = idAt(e.target);
                if (id) open(id);
              }}
            >
              <defs>
                <clipPath id="map-clip">
                  <rect x="0" y="0" width={MAP_SIZE.width} height={MAP_SIZE.height} />
                </clipPath>
                <filter id="map-glow" x="-50%" y="-50%" width="200%" height="200%">
                  <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000" floodOpacity="0.45" />
                  <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="#ff8da0" floodOpacity="0.5" />
                </filter>
              </defs>
              {/* clipped, so a zoomed province never spills over the page */}
              <g clipPath="url(#map-clip)">
                <g
                  style={{
                    transform: `translate(${tx}px, ${ty}px) scale(${s})`,
                    transformOrigin: "0 0",
                    transition: reduce ? undefined : "transform 700ms cubic-bezier(.22,.9,.24,1)",
                  }}
                >
                  {/* the rest of the map dims softly while one place is chosen */}
                  <g style={{ opacity: focus ? 0.62 : 1, transition: "opacity 300ms ease" }}>{base}</g>
                  {PROVINCES.map((pr) => (
                    <path
                      key={`b-${pr.id}`}
                      d={PROVINCE_PATHS[pr.id].d}
                      fill="none"
                      stroke="#e8f0fa"
                      strokeOpacity={zoom && pr.id !== zoom ? 0.1 : 0.45}
                      strokeWidth={1.1}
                      vectorEffect="non-scaling-stroke"
                      pointerEvents="none"
                    />
                  ))}
                  {/* flight lines from the three busiest districts, leaving towards abroad */}
                  {!zoom &&
                    hotspots.slice(0, 3).map(({ id, c }) => (
                      <path
                        key={`f-${id}`}
                        d={`M${c[0]} ${c[1]} Q${(c[0] + ABROAD[0]) / 2} ${Math.min(c[1], ABROAD[1]) - 40} ${ABROAD[0]} ${ABROAD[1]}`}
                        fill="none"
                        stroke={focus === id ? "#ffc2cc" : "#e8f0fa"}
                        strokeOpacity={focus === id ? 0.85 : 0.22}
                        strokeWidth={focus === id ? 1.5 : 1}
                        strokeDasharray="4 7"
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
                      strokeWidth={1.6}
                      vectorEffect="non-scaling-stroke"
                      filter="url(#map-glow)"
                      pointerEvents="none"
                      className={isDistrict ? "map-lift" : "map-lift-soft"}
                      style={{ transformOrigin: `${CENTRE[focus][0]}px ${CENTRE[focus][1]}px` }}
                    />
                  )}
                  {hotspots.map(({ id, c, r }) => (
                    <g key={`h-${id}`} pointerEvents="none" opacity={focus && focus !== id ? 0.5 : 1} style={{ transition: "opacity 300ms ease" }}>
                      <circle cx={c[0]} cy={c[1]} r={r / s} fill="none" stroke="#ffd7de" strokeWidth={1} vectorEffect="non-scaling-stroke" className="map-pulse" />
                      <circle cx={c[0]} cy={c[1]} r={Math.max(1.3, r * 0.42) / s} fill="#ffe4e9" />
                    </g>
                  ))}
                </g>
              </g>
            </svg>
          )}

          {/* a small name tag pinned to the chosen place; the numbers are in the panel under the map */}
          {focus && data && CENTRE[focus] && (
            <div
              className="pointer-events-none absolute z-10 whitespace-nowrap"
              style={{
                left: `${tagLeft}%`,
                top: `${tagTop}%`,
                transform: `translate(-50%, ${tagBelow ? "14px" : "calc(-100% - 14px)"})`,
                transition: reduce ? undefined : "left 380ms cubic-bezier(.22,.9,.24,1), top 380ms cubic-bezier(.22,.9,.24,1)",
              }}
              aria-hidden="true"
              data-testid="map-label"
            >
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold text-blue-950 shadow-lift">
                {nameOf(focus)}
                <span className="tabular-nums text-[#b5232f]">{fmt(valueOf(focus), lang)}</span>
              </span>
            </div>
          )}
        </div>

        {/* the details panel */}
        <aside className="grid gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:grid-cols-2 sm:gap-6" aria-label={ne ? "विवरण" : "Details"}>
          {info ? (
            <div data-testid="map-info">
              <p className="text-lg font-bold leading-tight">{info.title}</p>
              <p className="text-xs text-blue-300">{info.sub}</p>
              <p className="mt-3 text-3xl font-extrabold leading-none tracking-tight tabular-nums text-[#ff8da0]">{fmt(shownValue, lang)}</p>
              <p className="mt-1 text-xs text-blue-200">
                {metric === "new" ? (ne ? "पहिलो पटकको श्रम स्वीकृति" : "first-time labour approvals") : ne ? "श्रम स्वीकृति" : "labour approvals"}
              </p>
              <div className="mt-3">
                <div className="flex h-2 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                  <span className="bg-[#5a8fd3] transition-[width] duration-500" style={{ width: `${100 - femaleShare}%` }} />
                  <span className="bg-[#ff8da0] transition-[width] duration-500" style={{ width: `${femaleShare}%` }} />
                </div>
                <p className="mt-1.5 flex justify-between text-[11px] text-blue-200">
                  <span>
                    {ne ? "पुरुष" : "Men"} <b className="text-white tabular-nums">{fmt(info.male, lang)}</b>
                  </span>
                  <span>
                    {ne ? "महिला" : "Women"} <b className="text-white tabular-nums">{fmt(info.female, lang)}</b>
                  </span>
                </p>
              </div>
              <p className="mt-2 text-[11px] font-semibold text-blue-300">{info.rank}</p>
            </div>
          ) : (
            <div className="h-36 animate-pulse rounded-xl bg-white/5" aria-hidden="true" />
          )}

          {data && (
            <div className="border-t border-white/10 pt-3 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-300">
                {provinceView ? (ne ? "सबैभन्दा धेरै · प्रदेश" : "Busiest provinces") : ne ? "सबैभन्दा धेरै · जिल्ला" : "Busiest districts"}
              </p>
              <ol className="mt-2 space-y-0.5">
                {top5.map((id, i) => (
                  <li key={id}>
                    <button
                      type="button"
                      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(id)}
                      onPointerLeave={() => setHover(null)}
                      onFocus={() => setHover(id)}
                      onBlur={() => setHover(null)}
                      onClick={() => open(id)}
                      className={`group w-full rounded-lg px-2 py-1.5 text-left transition-colors ${focus === id ? "bg-white/12" : "hover:bg-white/8"}`}
                    >
                      <span className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="truncate font-semibold">
                          <span className="mr-1.5 text-blue-300 tabular-nums">{digits(i + 1, lang)}</span>
                          {nameOf(id)}
                        </span>
                        <span className="shrink-0 font-bold tabular-nums">{fmt(valueOf(id), lang)}</span>
                      </span>
                      <span className="mt-1 block h-1 overflow-hidden rounded-full bg-white/10">
                        <span
                          className="block h-full rounded-full bg-[linear-gradient(90deg,#3a74c4,#e23a55)] transition-[width] duration-700"
                          style={{ width: `${(valueOf(id) / top5Max) * 100}%` }}
                        />
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          )}

        </aside>
      </div>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      {data && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-white/10 pt-3 text-[11px] text-blue-200">
          <span className="flex items-center gap-2" aria-hidden="true">
            {ne ? "कम" : "Fewer"}
            <span className="h-1.5 w-32 rounded-full bg-[linear-gradient(90deg,rgb(26_60_105),rgb(58_116_196),rgb(215_38_61))]" />
            {ne ? "धेरै" : "More"}
          </span>
          <span className="min-w-0 flex-1 text-right">
            {ne ? "श्रम स्वीकृतिको संख्या, मानिसको होइन; भारत जानेहरू यसमा छैनन्।" : "Counts labour approvals, not people; work in India is not included."}{" "}
            {period && (
              <a href={period.source_url} target="_blank" rel="noreferrer" className="font-semibold text-white underline underline-offset-2">
                {period.kind === "month" ? (ne ? "स्रोत: वैदेशिक रोजगार विभाग" : "Source: DoFE") : ne ? "स्रोत: श्रम मन्त्रालय" : "Source: Ministry of Labour"}
                {period.end_date ? (ne ? ` (${digits(period.end_date, lang)} सम्म)` : ` (to ${period.end_date})`) : ""}
              </a>
            )}
          </span>
        </div>
      )}

      {data && (
        <details className="mt-3 text-xs">
          <summary className="cursor-pointer font-semibold text-blue-100 hover:text-white">
            {ne ? "सबै ७७ जिल्लाको तालिका" : "Table of all 77 districts"}
          </summary>
          <div className="mt-2 max-h-72 overflow-auto rounded-lg border border-white/10">
            <table className="w-full text-left">
              <caption className="sr-only">{ne ? "जिल्ला अनुसार श्रम स्वीकृति" : "Labour approvals by district"}</caption>
              <thead className="sticky top-0 bg-[#12305a] text-blue-200">
                <tr>
                  <th className="px-2 py-1.5">#</th>
                  <th className="px-2 py-1.5">{ne ? "जिल्ला" : "District"}</th>
                  <th className="px-2 py-1.5">{ne ? "प्रदेश" : "Province"}</th>
                  <th className="px-2 py-1.5 text-right">{ne ? "जम्मा" : "Total"}</th>
                  <th className="px-2 py-1.5 text-right">{ne ? "महिला" : "Women"}</th>
                </tr>
              </thead>
              <tbody>
                {[...rows.values()]
                  .sort((a, b) => b[key] - a[key])
                  .map((r, i) => {
                    const d = DIST.get(r.district);
                    const p = d ? PROV.get(d.province) : undefined;
                    return (
                      <tr key={r.district} className="border-t border-white/5">
                        <td className="px-2 py-1 text-blue-300">{digits(i + 1, lang)}</td>
                        <td className="px-2 py-1">{d ? (ne ? d.ne : d.en) : r.district}</td>
                        <td className="px-2 py-1 text-blue-200">{p ? (ne ? p.ne : p.en) : ""}</td>
                        <td className="px-2 py-1 text-right font-semibold">{fmt(r[key], lang)}</td>
                        <td className="px-2 py-1 text-right text-blue-200">{fmt(metric === "new" ? r.new_female : r.all_female, lang)}</td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </section>
  );
}
