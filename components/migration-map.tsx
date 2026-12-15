"use client";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { DISTRICTS, PROVINCES, type ProvinceId } from "@/lib/districts";
import { destinationName, destinationOf, type CountryCount, type ProvinceCountry } from "@/lib/destinations";
import { destinationChecks, isFreeVisaDestination } from "@/lib/destination-rules";
import { centroid } from "@/lib/geo";
import { byProvince, ranks, type DistrictCount, type Metric, type Period } from "@/lib/migration";
import { DISTRICT_PATHS, MAP_SIZE, PROVINCE_PATHS, type Box } from "@/lib/nepal-map";
import { digits, fmt } from "@/lib/format";
import Link from "next/link";
import { EmbassyHelp } from "./embassy-help";
import { useLang } from "./lang";

/**
 * Interactive map of labour approvals, from DoFE's monthly reports and the Ministry of Labour's annual report.
 * - Hover or tap a district: it lifts out of the map, the rest dims, and a tag with its name and number is pinned to it.
 * - Flight lines run to the top destination countries, which sit in the empty corners of the drawing so they never
 *   cover a district. Thicker lines mean more workers. Destinations are never published by district, so:
 *   - for a year, they come from the ministry's table by province: hovering a district or province shows that
 *     province's own destinations, and the lines start from the middle of the province;
 *   - for a month, DoFE publishes only national figures: the lines start from the middle of Nepal and do not change
 *     with the place chosen.
 * - Province view: tap a province to zoom into its districts.
 * - When nobody is using it, the map tours the busiest districts. It pauses on hover, touch or keyboard focus, only
 *   runs while on screen, and is off when the phone asks for reduced motion (so are the planes).
 * - Keyboard: arrow keys move through the places by rank, Enter zooms into the province, Escape goes back.
 *   A screen reader hears each choice, and the table under the map has every number.
 */
type Data = { periods: Period[]; period: string | null; districts: DistrictCount[]; countries?: CountryCount[]; provinceCountries?: ProvinceCountry[] };
const DIST = new Map(DISTRICTS.map((d) => [d.id, d]));
const PROV = new Map(PROVINCES.map((p) => [p.id, p]));
const CENTRE: Record<string, [number, number]> = Object.fromEntries([
  ...DISTRICTS.map((d) => [d.id, centroid(DISTRICT_PATHS[d.id].d)]),
  ...PROVINCES.map((p) => [p.id, centroid(PROVINCE_PATHS[p.id].d)]),
]);
/** Where the lines start when no district is chosen: the middle of the country. */
const NEPAL_MIDDLE: [number, number] = [330, 205];
/**
 * Label slots, in drawing units, in the two areas Nepal's outline leaves empty (measured from the outlines):
 * below the far west for westward destinations, above the far east for eastward ones. The dot is where the line ends;
 * west labels sit to the left of their dot, east labels to the right.
 */
const SLOTS: Record<"west" | "east", [number, number][]> = {
  west: [
    [126, 216],
    [126, 240],
    [126, 264],
    [126, 288],
    [126, 312],
  ],
  east: [
    [470, 56],
    [470, 80],
    [470, 104],
  ],
};
const MAX_DESTINATIONS = 8; // at most 5 to the west and 3 to the east, one tidy column each
const TOUR_MS = 3000;
const IDLE_MS = 4000;
const EMPTY = "#efe6d4";

/** Sand for few, brand navy in the middle, crimson for the most. Square-root scale, so small districts still differ. */
function colour(v: number, max: number) {
  const t = max > 0 ? Math.sqrt(v / max) : 0;
  const stops: [number, number[]][] = [
    [0, [236, 225, 204]],
    [0.5, [58, 100, 160]],
    [1, [181, 35, 47]],
  ];
  for (let i = 1; i < stops.length; i++) {
    const [a, ca] = stops[i - 1];
    const [b, cb] = stops[i];
    if (t <= b) {
      const u = (t - a) / (b - a);
      return `rgb(${ca.map((c, j) => Math.round(c + (cb[j] - c) * u)).join(" ")})`;
    }
  }
  return "rgb(181 35 47)";
}

/** Scale and offset that fit a box into the drawing, with a little margin. */
function fit(box: Box | null) {
  if (!box) return { s: 1, tx: 0, ty: 0 };
  const [x0, y0, x1, y1] = box;
  const pad = 18;
  const s = Math.min((MAP_SIZE.width - 2 * pad) / (x1 - x0), (MAP_SIZE.height - 2 * pad) / (y1 - y0), 4);
  return { s, tx: (MAP_SIZE.width - s * (x1 - x0)) / 2 - s * x0, ty: (MAP_SIZE.height - s * (y1 - y0)) / 2 - s * y0 };
}

/** A curved flight line from a district to a destination dot, bowing upwards like a flight path. */
function arc([x0, y0]: readonly [number, number], [x1, y1]: readonly [number, number]) {
  const mx = (x0 + x1) / 2;
  const lift = Math.min(90, Math.hypot(x1 - x0, y1 - y0) * 0.35);
  return `M${x0.toFixed(1)} ${y0.toFixed(1)} Q${mx.toFixed(1)} ${(Math.min(y0, y1) - lift).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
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

/** Counts to the target in about a second; jumps straight there when motion is reduced. */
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
      const u = Math.min(1, (t - t0) / 1100);
      const v = Math.round(start + (target - start) * (1 - (1 - u) ** 3));
      from.current = v;
      setValue(v);
      if (u < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, reduce]);
  return value;
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  compact = false,
}: {
  compact?: boolean;
  value: T;
  options: { id: T; text: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className={`flex rounded-full border border-slate-300/70 bg-white/80 ${compact ? "p-0.5" : "p-1"}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={`rounded-full font-bold transition-colors duration-200 ${compact ? "min-h-6 px-2.5 text-[11px]" : "min-h-8 px-3.5 text-xs"} ${
            value === o.id ? "bg-blue-900 text-white shadow-sm" : "text-slate-600 hover:text-blue-900"
          }`}
        >
          {o.text}
        </button>
      ))}
    </div>
  );
}

/** `bare`: no card, for placing the map straight on the hero illustration, with small filters along the top. */
export function MigrationMap({ bare = false }: { bare?: boolean }) {
  const selectCls = bare
    ? "min-h-7 rounded-full border border-slate-300/70 bg-white/80 px-2.5 text-[11px] font-bold text-blue-900"
    : "min-h-10 rounded-full border border-slate-200 bg-slate-50 px-3.5 text-xs font-bold text-blue-900";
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
  const [hoverDest, setHoverDest] = useState<string | null>(null);
  // the destination whose "before you sign" checks are open under the map
  const [openDest, setOpenDest] = useState<{ country: string; name_en: string } | null>(null);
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
  const shownTotal = useCountUp(total, reduce);
  const provinceView = view === "province" && !zoom;

  // Which place the destinations describe: the province of the chosen place when the period has destinations by
  // province, otherwise all of Nepal. Never a district: that breakdown is not published.
  const byProvinceData = (data?.provinceCountries?.length ?? 0) > 0;
  const focusNow = hover ?? picked ?? tour;
  const scope: ProvinceId | null = byProvinceData
    ? ((focusNow && (DIST.get(focusNow)?.province ?? (PROV.has(focusNow as ProvinceId) ? (focusNow as ProvinceId) : null))) || zoom)
    : null;

  // The top destinations that have a side of the map, each given a free label slot on its side.
  const destinations = useMemo(() => {
    const source: { country: string; name_en: string; value: number }[] = byProvinceData
      ? (data?.provinceCountries ?? []).filter((r) => r.province === scope).map((r) => ({ country: r.country, name_en: r.name_en, value: r.new_total }))
      : (data?.countries ?? []).map((r) => ({ country: r.country, name_en: r.name_en, value: r[key] }));
    // shares are of the whole place, "others" included; the rows add up to its total (checked when loaded)
    const all = source.reduce((n, r) => n + r.value, 0);
    const others = source.find((r) => r.country === "others")?.value ?? 0;
    const free = { west: [...SLOTS.west], east: [...SLOTS.east] };
    const list: { row: { country: string; name_en: string }; value: number; share: number; dot: [number, number]; side: "west" | "east" }[] = [];
    for (const row of [...source].sort((a, b) => b.value - a.value)) {
      if (list.length >= MAX_DESTINATIONS || row.country === "others") continue;
      const side = destinationOf(row.country).side ?? destinationOf(row.name_en).side;
      if (!side || !free[side].length || row.value <= 0) continue;
      list.push({ row, value: row.value, share: all > 0 ? row.value / all : 0, dot: free[side].shift()!, side });
    }
    return { list, others };
  }, [data, key, byProvinceData, scope]);
  const destList = destinations.list;
  const topShare = destList[0]?.share || 1;

  // What the arrow keys and the tour move through, busiest first.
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

  const focus = focusNow;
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

  // What a screen reader hears when a place is chosen with the keyboard or a tap.
  const announce = (() => {
    if (!picked) return "";
    if (DIST.has(picked) && rows.has(picked)) {
      const d = DIST.get(picked)!;
      const p = PROV.get(d.province)!;
      return ne
        ? `${d.ne}, ${p.ne} प्रदेश: ${fmt(valueOf(picked), lang)}। ७७ जिल्लामध्ये ${digits(distRank[picked], lang)} औं।`
        : `${d.en}, ${p.en} Province: ${fmt(valueOf(picked), lang)}. Rank ${distRank[picked]} of 77 districts.`;
    }
    if (PROV.has(picked as ProvinceId)) {
      const p = PROV.get(picked as ProvinceId)!;
      return ne
        ? `${p.ne} प्रदेश: ${fmt(valueOf(picked), lang)}। ७ प्रदेशमध्ये ${digits(provRank[picked], lang)} औं।`
        : `${p.en} Province: ${fmt(valueOf(picked), lang)}. Rank ${provRank[picked]} of 7 provinces.`;
    }
    return "";
  })();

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
          stroke="#fffcf5"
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
        stroke="#fffcf5"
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

  // Flight lines start at the chosen place, or the middle of Nepal. They are drawn in screen units, unzoomed,
  // and hidden while a province is zoomed in, so the labels never cover a district.
  const showFlights = !zoom && destList.length > 0;
  const origin = scope ? toScreen(CENTRE[scope]) : NEPAL_MIDDLE;
  const flightKey = `${scope ?? "nepal"}-${metric}-${data?.period}`;
  const scopeName = scope ? (ne ? `${PROV.get(scope)!.ne} प्रदेश` : `${PROV.get(scope)!.en} Province`) : ne ? "सम्पूर्ण नेपाल" : "All of Nepal";
  const destHeading = byProvinceData
    ? ne
      ? `${scopeName}का प्रमुख गन्तव्य · पहिलो पटक`
      : `Top destinations from ${scopeName} · first time`
    : ne
      ? "प्रमुख गन्तव्य · सम्पूर्ण नेपाल"
      : "Top destinations · all of Nepal";
  const othersText =
    destinations.others > 0 ? (ne ? `अन्य देश ${fmt(destinations.others, lang)}` : `Other countries ${fmt(destinations.others, lang)}`) : "";

  // The name tag sits just above the chosen place and stays inside the map.
  const [fx, fy] = focus && CENTRE[focus] ? toScreen(CENTRE[focus]) : [0, 0];
  const tagLeft = Math.min(97, Math.max(3, (fx / MAP_SIZE.width) * 100));
  // Near the left or right edge the tag is anchored by that edge (4 px in), so it is never cut off on a narrow screen.
  const tagSide = tagLeft < 22 ? "left" : tagLeft > 78 ? "right" : "centre";
  const tagTop = (fy / MAP_SIZE.height) * 100;
  const tagBelow = tagTop < 22;

  if (failed) {
    return (
      <div className="flex min-h-[420px] items-center justify-center rounded-3xl border border-slate-200 bg-white p-6 text-center text-slate-700">
        {ne ? "नक्साको तथ्यांक अहिले लोड हुन सकेन।" : "The map data could not be loaded right now."}
      </div>
    );
  }

  return (
    <section
      ref={box}
      aria-labelledby="map-title"
      className={`relative min-w-0 max-w-full text-slate-900 ${bare ? "" : "rounded-[28px] border border-slate-200 bg-white p-4 shadow-lift sm:p-6"}`}
      data-testid="migration-map"
      onPointerEnter={() => {
        pointerIn.current = true;
        setTour(null);
      }}
      onPointerLeave={() => {
        pointerIn.current = false;
        lastUse.current = Date.now();
        setHover(null);
        setHoverDest(null);
      }}
    >
      {/* header: the question on the left (it may wrap), the total pinned to the right; stacked on phones */}
      <div className={bare ? "sr-only" : "grid gap-x-6 gap-y-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"}>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8a6d3b]">
            {ne ? "वैदेशिक रोजगार · श्रम स्वीकृति" : "Foreign employment · labour approvals"}
          </p>
          <h2 id="map-title" className="mt-1 text-xl font-bold leading-snug sm:text-2xl">
            {ne ? "कुन जिल्लाबाट कति जना, कुन देश गए?" : "How many went abroad, from where, to where?"}
          </h2>
        </div>
        <div className="sm:text-right">
          <p className="text-4xl font-extrabold leading-none tracking-tight tabular-nums sm:text-5xl" data-testid="map-total">
            {fmt(shownTotal, lang)}
          </p>
          <p className="mt-1 whitespace-nowrap text-xs text-slate-500">
            {metric === "new" ? (ne ? "पहिलो पटकको स्वीकृति" : "first-time approvals") : ne ? "जम्मा स्वीकृति" : "total approvals"}
            {period ? ` · ${ne ? period.label_ne : period.label_en}` : ""}
          </p>
        </div>
      </div>

      {/* one row of controls */}
      <div className={`flex flex-wrap items-center ${bare ? "gap-1.5" : "mt-4 gap-2"}`}>
        <Segmented
          compact={bare}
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
          compact={bare}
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
        <div className={bare ? "ml-auto flex flex-wrap items-center justify-end gap-1.5" : "contents"}>
        {data && data.periods.length > 1 && (
          <select
            aria-label={ne ? "अवधि" : "Period"}
            value={data.period ?? ""}
            onChange={(e) => {
              used();
              setPeriodKey(e.target.value);
            }}
            className={selectCls}
          >
            {data.periods.map((p) => (
              <option key={p.key} value={p.key}>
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
              className={selectCls}
            >
              <option value="">
                {ne ? "जिल्ला खोज्नुहोस्…" : "Find a district…"}
              </option>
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
        )}
        {zoom && (
          <button
            type="button"
            onClick={reset}
            className={`${selectCls} transition-colors hover:bg-white`}
          >
            {ne ? "← सम्पूर्ण नेपाल" : "← All of Nepal"}
          </button>
        )}
        </div>
      </div>
      {bare && (
        <p className="mt-1.5 text-[11px] text-slate-600">
          <span className="text-sm font-extrabold tabular-nums text-blue-900">{fmt(shownTotal, lang)}</span>{" "}
          {metric === "new" ? (ne ? "पहिलो पटकको स्वीकृति" : "first-time approvals") : ne ? "जम्मा स्वीकृति" : "total approvals"}
          {period ? ` · ${ne ? period.label_ne : period.label_en}` : ""}
        </p>
      )}

      {/* the map */}
      <div
        className={`relative outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${bare ? "mt-1 rounded-2xl" : "mt-4 overflow-hidden rounded-2xl bg-[#fbf6ec] ring-1 ring-slate-200"}`}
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
          <div className="aspect-[640/330] w-full animate-pulse bg-slate-100" aria-hidden="true" />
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
                <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#4a3a1e" floodOpacity="0.28" />
                <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="#b5232f" floodOpacity="0.3" />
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
                    stroke="#14284b"
                    strokeOpacity={zoom && pr.id !== zoom ? 0.12 : 0.5}
                    strokeWidth={1.1}
                    vectorEffect="non-scaling-stroke"
                    pointerEvents="none"
                  />
                ))}
                {/* the chosen place, lifted out of the map */}
                {focus && (isDistrict ? DISTRICT_PATHS[focus] : PROVINCE_PATHS[focus]) && (
                  <path
                    key={`lift-${focus}`}
                    d={(isDistrict ? DISTRICT_PATHS[focus] : PROVINCE_PATHS[focus]).d}
                    fill="#b5232f"
                    stroke="#fffcf5"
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
                    <circle cx={c[0]} cy={c[1]} r={r / s} fill="none" stroke="#b5232f" strokeWidth={1} vectorEffect="non-scaling-stroke" className="map-pulse" />
                    <circle cx={c[0]} cy={c[1]} r={Math.max(1.3, r * 0.42) / s} fill="#b5232f" />
                  </g>
                ))}
              </g>

              {/* flight lines to the destination countries, in unzoomed screen units */}
              {showFlights && (
                <g key={flightKey} pointerEvents="none">
                  {destList.map((d, i) => {
                    const on = hoverDest === d.row.country;
                    const dim = hoverDest && !on;
                    const path = arc(origin, d.dot);
                    return (
                      <g key={d.row.country}>
                        <path
                          id={`flight-${i}`}
                          d={path}
                          fill="none"
                          stroke={on ? "#b5232f" : "#14284b"}
                          strokeOpacity={dim ? 0.12 : on ? 0.95 : 0.34 + 0.4 * (d.share / topShare)}
                          strokeWidth={0.8 + 3 * Math.sqrt(d.share / topShare)}
                          strokeLinecap="round"
                          strokeDasharray="5 7"
                          className="map-flow map-draw"
                          style={{ animationDelay: `${i * 70}ms` }}
                        />
                        <circle cx={d.dot[0]} cy={d.dot[1]} r={on ? 4 : 3} fill={on ? "#b5232f" : "#14284b"} />
                        {/* small planes on the three biggest routes */}
                        {!reduce && i < 3 && !dim && (
                          <g opacity={0.95}>
                            <path d="M-6 0 L5 0 M-1 -4 L2 0 L-1 4 M-5 -2 L-4 0 L-5 2" stroke="#14284b" strokeWidth={1.6} strokeLinecap="round" fill="none" />
                            <animateMotion dur={`${3.2 + i * 0.6}s`} repeatCount="indefinite" rotate="auto" begin={`${i * 0.5}s`}>
                              <mpath href={`#flight-${i}`} />
                            </animateMotion>
                          </g>
                        )}
                      </g>
                    );
                  })}
                </g>
              )}
            </g>
          </svg>
        )}

        {/* destination labels in the empty corners (tablets and computers) */}
        {data && byProvinceData && !scope && !zoom && (
          <p
            className="pointer-events-none absolute hidden whitespace-nowrap rounded-full border border-slate-200 bg-white/95 px-3 py-1 text-[11px] font-semibold text-slate-700 sm:block"
            style={{ right: "1.5%", top: `${(SLOTS.east[0][1] / MAP_SIZE.height) * 100}%`, transform: "translateY(-50%)" }}
          >
            {ne ? "जिल्ला वा प्रदेशमा माउस राख्नुहोस्: त्यस प्रदेशका गन्तव्य देखिन्छ" : "Hover over a district or province to see where its people went"}
          </p>
        )}
        {data && showFlights && (
          <div className="pointer-events-none absolute inset-0 hidden sm:block">
            <p
              className="absolute whitespace-nowrap text-right text-[10px] font-semibold uppercase leading-snug tracking-[0.1em] text-[#8a6d3b]"
              style={{ right: "1.5%", top: "2.5%" }}
              data-testid="map-dest-heading"
            >
              {destHeading}
              {othersText && <span className="block normal-case tracking-normal text-slate-500">{othersText}</span>}
            </p>
            {destList.map((d) => {
              const on = hoverDest === d.row.country;
              return (
                <button
                  key={d.row.country}
                  type="button"
                  onClick={() => {
                    used();
                    setOpenDest((cur) => (cur?.country === d.row.country ? null : d.row));
                  }}
                  aria-pressed={openDest?.country === d.row.country}
                  aria-label={ne ? `${destinationName(d.row, ne)}: हस्ताक्षरअघि जाँच्ने कुरा` : `${destinationName(d.row, ne)}: what to check before signing`}
                  onPointerEnter={() => setHoverDest(d.row.country)}
                  onPointerLeave={() => setHoverDest(null)}
                  className={`pointer-events-auto absolute inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-[3px] text-[11px] font-bold leading-tight transition-colors duration-200 ${
                    on ? "border-[#b5232f] bg-white text-blue-950" : "border-slate-200 bg-white/95 text-slate-900"
                  }`}
                  style={{
                    left: `${(d.dot[0] / MAP_SIZE.width) * 100}%`,
                    top: `${(d.dot[1] / MAP_SIZE.height) * 100}%`,
                    transform: d.side === "west" ? "translate(calc(-100% - 8px), -50%)" : "translate(8px, -50%)",
                  }}
                  data-testid="map-destination"
                >
                  <span>{destinationName(d.row, ne)}</span>
                  <span className={`tabular-nums text-[#b5232f]`}>{fmt(d.value, lang)}</span>
                  {on && <span className="tabular-nums text-slate-500">{digits(Math.round(d.share * 100), lang)}%</span>}
                </button>
              );
            })}
          </div>
        )}

        {/* a small name tag pinned to the chosen place, with its number */}
        {focus && data && CENTRE[focus] && (
          <div
            className="pointer-events-none absolute z-10 whitespace-nowrap"
            style={{
              ...(tagSide === "left"
                ? { left: `max(4px, calc(${tagLeft}% - 12px))` }
                : tagSide === "right"
                  ? { right: `max(4px, calc(${100 - tagLeft}% - 12px))` }
                  : { left: `${tagLeft}%` }),
              top: `${tagTop}%`,
              transform: `translate(${tagSide === "centre" ? "-50%" : "0"}, ${tagBelow ? "14px" : "calc(-100% - 14px)"})`,
              transition: reduce ? undefined : "left 380ms cubic-bezier(.22,.9,.24,1), top 380ms cubic-bezier(.22,.9,.24,1)",
            }}
            aria-hidden="true"
            data-testid="map-label"
          >
            <span className="inline-flex items-center gap-2 rounded-full bg-blue-900 px-3 py-1 text-xs font-bold text-white shadow-lift">
              {nameOf(focus)}
              <span className="tabular-nums text-[#ffc2cc]">{fmt(valueOf(focus), lang)}</span>
            </span>
          </div>
        )}
      </div>

      {/* phones: the destinations as one scrollable row, since labels on a small map would be too small */}
      {data && destList.length > 0 && (
        <div className="mt-3 min-w-0 sm:hidden">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8a6d3b]">{destHeading}</p>
          <ul className="mt-1.5 flex max-w-full gap-2 overflow-x-auto overscroll-x-contain pb-1 [scrollbar-width:none]">
            {destList.map((d) => (
              <li key={d.row.country} className="shrink-0">
                <button
                  type="button"
                  onClick={() => setOpenDest((cur) => (cur?.country === d.row.country ? null : d.row))}
                  aria-pressed={openDest?.country === d.row.country}
                  className={`min-h-9 rounded-full border px-3 py-1 text-xs font-bold ${
                    openDest?.country === d.row.country ? "border-blue-900 bg-blue-900 text-white" : "border-slate-200 bg-white text-slate-900"
                  }`}
                >
                  {destinationName(d.row, ne)} <span className={`tabular-nums ${openDest?.country === d.row.country ? "text-[#ffc2cc]" : "text-[#b5232f]"}`}>{fmt(d.value, lang)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* "Going to UAE? Before you sign": only rules the contract check applies, each with its source */}
      {openDest && (
        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5" role="region" aria-live="polite" aria-label={ne ? "हस्ताक्षरअघि जाँच्ने कुरा" : "Before you sign"} data-testid="dest-checks">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-base font-bold text-slate-950 sm:text-lg">
                {ne ? `${destinationName(openDest, ne)} जाँदै हुनुहुन्छ? हस्ताक्षरअघि जाँच्नुहोस्:` : `Going to ${destinationName(openDest, ne)}? Before you sign:`}
              </p>
              {isFreeVisaDestination(openDest.country) && (
                <p className="mt-0.5 text-xs font-semibold text-[#8a6d3b]">{ne ? "निःशुल्क भिसा, निःशुल्क टिकट नीतिको देश" : "A free-visa free-ticket country"}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setOpenDest(null)}
              className="shrink-0 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              {ne ? "बन्द" : "Close"}
            </button>
          </div>
          <ul className="mt-3 space-y-2">
            {destinationChecks(openDest.country).map((c) => (
              <li key={c.id} className="flex gap-2.5 text-sm text-slate-800">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#b5232f]" aria-hidden="true" />
                <span>
                  {ne ? c.text.ne : c.text.en}{" "}
                  <a href={c.source.url} target="_blank" rel="noreferrer" className="text-xs font-semibold text-blue-900 underline underline-offset-2">
                    {ne ? "स्रोत" : "Source"}
                  </a>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4">
            <EmbassyHelp country={openDest.country} countryName={destinationName(openDest, ne)} />
          </div>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Link href="/analyze" className="btn-primary text-sm">
              {ne ? "आफ्नो सम्झौता जाँच्नुहोस्" : "Check your contract"}
            </Link>
            <Link href="/agencies" className="btn-secondary text-sm">
              {ne ? "एजेन्सी जाँच्नुहोस्" : "Check an agency"}
            </Link>
          </div>
        </div>
      )}

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      {data && bare && (
        <div className="mt-1 flex items-center justify-between gap-3 text-[10px] text-slate-600">
          <span className="flex items-center gap-1.5" aria-hidden="true">
            {ne ? "कम" : "Fewer"}
            <span className="h-1 w-20 rounded-full bg-[linear-gradient(90deg,rgb(236_225_204),rgb(58_100_160),rgb(181_35_47))]" />
            {ne ? "धेरै" : "More"}
          </span>
          {period && (
            <a href={period.source_url} target="_blank" rel="noreferrer" className="font-semibold text-blue-900 underline underline-offset-2">
              {period.kind === "month" ? (ne ? "स्रोत: वैदेशिक रोजगार विभाग" : "Source: DoFE") : ne ? "स्रोत: श्रम मन्त्रालय" : "Source: Ministry of Labour"}
            </a>
          )}
        </div>
      )}

      {data && !bare && (
        <div className="mt-4 flex flex-col gap-2 border-t border-slate-200 pt-3 text-[11px] text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <span className="flex items-center gap-2" aria-hidden="true">
            {ne ? "कम" : "Fewer"}
            <span className="h-1.5 w-32 rounded-full bg-[linear-gradient(90deg,rgb(236_225_204),rgb(58_100_160),rgb(181_35_47))]" />
            {ne ? "धेरै" : "More"}
          </span>
          <span className="min-w-0 flex-1 leading-relaxed sm:text-right">
            {ne ? "श्रम स्वीकृतिको संख्या, मानिसको होइन; भारत जानेहरू यसमा छैनन्। " : "Counts labour approvals, not people; work in India is not included. "}
            {byProvinceData
              ? ne
                ? "गन्तव्य प्रदेश अनुसार, पहिलो पटकको स्वीकृति (वार्षिक प्रतिवेदनको तालिका ३.२); जिल्ला अनुसार गन्तव्य प्रकाशित छैन। "
                : "Destinations are by province, first-time approvals (annual report, Table 3.2); they are not published by district. "
              : (data.countries?.length ?? 0) > 0
                ? ne
                  ? "मासिक गन्तव्य सम्पूर्ण नेपालको मात्र प्रकाशित हुन्छ। "
                  : "Monthly destinations are published for all of Nepal only. "
                : ne
                  ? "यो अवधिको गन्तव्य विवरण छैन। "
                  : "No destination figures for this period. "}
            {period && (
              <a href={period.source_url} target="_blank" rel="noreferrer" className="font-semibold text-blue-900 underline underline-offset-2">
                {period.kind === "month" ? (ne ? "स्रोत: वैदेशिक रोजगार विभाग" : "Source: DoFE") : ne ? "स्रोत: श्रम मन्त्रालय" : "Source: Ministry of Labour"}
                {period.end_date ? (ne ? ` (${digits(period.end_date, lang)} सम्म)` : ` (to ${period.end_date})`) : ""}
              </a>
            )}
          </span>
        </div>
      )}

      {data && (
        <details className={bare ? "sr-only" : "mt-3 text-xs"}>
          <summary className="cursor-pointer font-semibold text-blue-900 hover:text-blue-950">
            {ne ? "सबै ७७ जिल्ला र गन्तव्य देशको तालिका" : "Table of all 77 districts and destination countries"}
          </summary>
          <div className="mt-2 grid gap-3 lg:grid-cols-2">
            <div className="max-h-72 overflow-auto rounded-lg border border-slate-200">
              <table className="w-full text-left">
                <caption className="sr-only">{ne ? "जिल्ला अनुसार श्रम स्वीकृति" : "Labour approvals by district"}</caption>
                <thead className="sticky top-0 bg-slate-100 text-slate-600">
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
                        <tr key={r.district} className="border-t border-slate-100">
                          <td className="px-2 py-1 text-slate-400">{digits(i + 1, lang)}</td>
                          <td className="px-2 py-1">{d ? (ne ? d.ne : d.en) : r.district}</td>
                          <td className="px-2 py-1 text-slate-500">{p ? (ne ? p.ne : p.en) : ""}</td>
                          <td className="px-2 py-1 text-right font-semibold">{fmt(r[key], lang)}</td>
                          <td className="px-2 py-1 text-right text-slate-500">{fmt(metric === "new" ? r.new_female : r.all_female, lang)}</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
            {byProvinceData && (
              <div className="max-h-72 overflow-auto rounded-lg border border-slate-200">
                <table className="w-full text-left">
                  <caption className="sr-only">{ne ? "प्रदेश अनुसार प्रमुख गन्तव्य, पहिलो पटकको श्रम स्वीकृति" : "Top destinations by province, first-time labour approvals"}</caption>
                  <thead className="sticky top-0 bg-slate-100 text-slate-600">
                    <tr>
                      <th className="px-2 py-1.5">{ne ? "प्रदेश" : "Province"}</th>
                      <th className="px-2 py-1.5">{ne ? "देश" : "Country"}</th>
                      <th className="px-2 py-1.5 text-right">{ne ? "पहिलो पटक" : "First time"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data.provinceCountries ?? []).map((r) => {
                      const p = PROV.get(r.province as ProvinceId);
                      return (
                        <tr key={`${r.province}-${r.country}`} className={`border-t border-slate-100 ${r.rank === 1 ? "border-t-slate-300" : ""}`}>
                          <td className="px-2 py-1 text-slate-500">{r.rank === 1 && p ? (ne ? p.ne : p.en) : ""}</td>
                          <td className="px-2 py-1">{r.country === "others" ? (ne ? "अन्य" : "Others") : destinationName(r, ne)}</td>
                          <td className="px-2 py-1 text-right font-semibold">{fmt(r.new_total, lang)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {data.countries && data.countries.length > 0 && (
              <div className="max-h-72 overflow-auto rounded-lg border border-slate-200">
                <table className="w-full text-left">
                  <caption className="sr-only">{ne ? "गन्तव्य देश अनुसार श्रम स्वीकृति" : "Labour approvals by destination country"}</caption>
                  <thead className="sticky top-0 bg-slate-100 text-slate-600">
                    <tr>
                      <th className="px-2 py-1.5">#</th>
                      <th className="px-2 py-1.5">{ne ? "देश" : "Country"}</th>
                      <th className="px-2 py-1.5 text-right">{ne ? "जम्मा" : "Total"}</th>
                      <th className="px-2 py-1.5 text-right">{ne ? "महिला" : "Women"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...data.countries]
                      .sort((a, b) => b[key] - a[key])
                      .map((c, i) => (
                        <tr key={c.country} className="border-t border-slate-100">
                          <td className="px-2 py-1 text-slate-400">{digits(i + 1, lang)}</td>
                          <td className="px-2 py-1">{destinationName(c, ne)}</td>
                          <td className="px-2 py-1 text-right font-semibold">{fmt(c[key], lang)}</td>
                          <td className="px-2 py-1 text-right text-slate-500">{fmt(metric === "new" ? c.new_female : c.all_female, lang)}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <p className="mt-2 text-[10px] text-slate-500">
            {ne ? "नक्साको सीमा:" : "Map boundaries:"}{" "}
            <a className="underline" href="https://github.com/openknowledgenp/localboundaries" target="_blank" rel="noreferrer">
              openknowledgenp/localboundaries
            </a>{" "}
            (MIT) · {ne ? "जिल्लाका नाम:" : "District names:"}{" "}
            <a className="underline" href="https://github.com/open-admin-data/nepal-administrative-divisions" target="_blank" rel="noreferrer">
              open-admin-data
            </a>{" "}
            (CC BY 4.0)
          </p>
        </details>
      )}
    </section>
  );
}
