"use client";
import { useEffect, useMemo, useState } from "react";
import { DISTRICTS, PROVINCES, type ProvinceId } from "@/lib/districts";
import { byProvince, ranks, type DistrictCount, type Metric, type Period } from "@/lib/migration";
import { DISTRICT_PATHS, MAP_SIZE, PROVINCE_PATHS, type Box } from "@/lib/nepal-map";
import { digits, fmt } from "@/lib/format";
import { useLang } from "./lang";

/**
 * Interactive map: labour approvals by district and province, from DoFE's monthly reports and the Ministry of Labour's
 * annual report. Hover or tap a district or province to see its numbers; tap a province in province view to zoom in.
 * Keyboard and screen-reader users get the same through the district list and the table under the map.
 */
type Data = { periods: Period[]; period: string | null; districts: DistrictCount[] };
const DIST = new Map(DISTRICTS.map((d) => [d.id, d]));
const PROV = new Map(PROVINCES.map((p) => [p.id, p]));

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

/** Transform that fits a box into the drawing, with a little margin. */
function fit(box: Box | null) {
  if (!box) return "translate(0px, 0px) scale(1)";
  const [x0, y0, x1, y1] = box;
  const pad = 14;
  const s = Math.min((MAP_SIZE.width - 2 * pad) / (x1 - x0), (MAP_SIZE.height - 2 * pad) / (y1 - y0), 4);
  const tx = (MAP_SIZE.width - s * (x1 - x0)) / 2 - s * x0;
  const ty = (MAP_SIZE.height - s * (y1 - y0)) / 2 - s * y0;
  return `translate(${tx}px, ${ty}px) scale(${s})`;
}

export function MigrationMap() {
  const { lang } = useLang();
  const ne = lang === "ne";
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [periodKey, setPeriodKey] = useState<string | null>(null);
  const [metric, setMetric] = useState<Metric>("all");
  const [view, setView] = useState<"district" | "province">("district");
  const [zoom, setZoom] = useState<ProvinceId | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);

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
  const total = metric === "new" ? period?.total_new : period?.total_all;

  // what the info card shows: what the pointer is over, else what was tapped, else the zoomed province, else Nepal
  const focus = hover ?? picked;
  const info = (() => {
    if (focus && DIST.has(focus) && rows.has(focus)) {
      const d = DIST.get(focus)!;
      const r = rows.get(focus)!;
      return {
        title: ne ? `${d.ne} · ${PROV.get(d.province)!.ne} प्रदेश` : `${d.en} · ${PROV.get(d.province)!.en} Province`,
        value: r[key],
        male: metric === "new" ? r.new_male : r.all_male,
        female: metric === "new" ? r.new_female : r.all_female,
        rank: ne ? `७७ जिल्लामध्ये ${digits(distRank[focus], lang)} औं` : `rank ${distRank[focus]} of 77 districts`,
      };
    }
    const pid = (focus && PROV.has(focus as ProvinceId) ? focus : zoom) as ProvinceId | null;
    if (pid) {
      const p = PROV.get(pid)!;
      const t = provTotals[pid];
      return {
        title: ne ? `${p.ne} प्रदेश` : `${p.en} Province`,
        value: t[key],
        male: metric === "new" ? t.new_male : t.all_male,
        female: metric === "new" ? t.new_female : t.all_female,
        rank: ne ? `७ प्रदेशमध्ये ${digits(provRank[pid], lang)} औं` : `rank ${provRank[pid]} of 7 provinces`,
      };
    }
    if (!period) return null;
    const all = Object.values(provTotals);
    return {
      title: ne ? "सम्पूर्ण नेपाल" : "All of Nepal",
      value: total ?? 0,
      male: all.reduce((s, t) => s + (metric === "new" ? t.new_male : t.all_male), 0),
      female: all.reduce((s, t) => s + (metric === "new" ? t.new_female : t.all_female), 0),
      rank: ne ? "जिल्ला वा प्रदेशमा माउस राख्नुहोस् वा थिच्नुहोस्" : "Hover over or tap a district or province",
    };
  })();

  const choose = (id: string) => {
    setPicked((cur) => (cur === id ? null : id));
  };
  const zoomBox = zoom ? PROVINCE_PATHS[zoom].box : null;
  const sorted = [...rows.values()].sort((a, b) => b[key] - a[key]);

  if (failed) {
    return (
      <div className="flex min-h-[420px] items-center justify-center rounded-3xl border border-white/10 bg-white/5 p-6 text-center text-blue-100">
        {ne ? "नक्साको तथ्यांक अहिले लोड हुन सकेन।" : "The map data could not be loaded right now."}
      </div>
    );
  }

  return (
    <section
      aria-labelledby="map-title"
      className="relative rounded-3xl border border-white/12 bg-[#0b2649]/80 p-4 text-white shadow-lift backdrop-blur-[2px] sm:p-5"
      data-testid="migration-map"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="map-title" className="text-base font-bold leading-snug sm:text-lg">
            {ne ? "कुन जिल्लाबाट कति जना विदेश काम गर्न गए?" : "How many went abroad for work, by district?"}
          </h2>
          <p className="mt-0.5 text-xs text-blue-200 sm:text-sm">
            {ne ? "श्रम स्वीकृतिको संख्या" : "Labour approvals"}
            {period ? ` · ${ne ? period.label_ne : period.label_en}` : ""}
          </p>
        </div>
        <div className="flex shrink-0 rounded-full border border-white/15 bg-white/5 p-1 text-xs font-bold" role="group" aria-label={ne ? "नक्सा" : "Map view"}>
          {(["district", "province"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => {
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
              onChange={(e) => setPeriodKey(e.target.value)}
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
              onClick={() => setMetric(m)}
              className={`min-h-8 rounded-md px-2.5 ${metric === m ? "bg-white/20 text-white" : "text-blue-200 hover:text-white"}`}
            >
              {m === "all" ? (ne ? "सबै" : "All") : ne ? "पहिलो पटक" : "First time"}
            </button>
          ))}
        </div>
        {zoom && (
          <button
            type="button"
            onClick={() => {
              setZoom(null);
              setPicked(null);
            }}
            className="min-h-9 rounded-lg border border-white/15 bg-white/5 px-3 font-bold text-white hover:bg-white/15"
          >
            {ne ? "← सम्पूर्ण नेपाल" : "← All of Nepal"}
          </button>
        )}
      </div>

      <div className="relative mt-2">
        {!data ? (
          <div className="aspect-[640/330] w-full animate-pulse rounded-2xl bg-white/5" aria-hidden="true" />
        ) : (
          <svg
            viewBox={`0 0 ${MAP_SIZE.width} ${MAP_SIZE.height}`}
            className="block h-auto w-full touch-manipulation select-none"
            role="img"
            aria-label={
              ne
                ? `नेपालको नक्सा: ${period ? period.label_ne : ""} मा जिल्ला अनुसार श्रम स्वीकृति। तलको सूचीबाट जिल्ला छान्न सकिन्छ।`
                : `Map of Nepal: labour approvals by district${period ? `, ${period.label_en}` : ""}. Choose a district from the list below.`
            }
            onPointerLeave={() => setHover(null)}
          >
            <g style={{ transform: fit(zoomBox), transformOrigin: "0 0", transition: "transform 450ms cubic-bezier(.2,.8,.2,1)" }}>
              {(view === "district" || zoom) &&
                DISTRICTS.map((d) => {
                  const p = DISTRICT_PATHS[d.id];
                  const dim = zoom && d.province !== zoom;
                  const on = focus === d.id;
                  return (
                    <path
                      key={d.id}
                      d={p.d}
                      fill={colour(distValues[d.id] ?? 0, maxDist)}
                      opacity={dim ? 0.18 : 1}
                      stroke={on ? "#ffffff" : "#0a2347"}
                      strokeWidth={(on ? 2 : 0.6) / (zoom ? 2.2 : 1)}
                      vectorEffect="non-scaling-stroke"
                      className="cursor-pointer transition-[fill,opacity] duration-300"
                      onPointerEnter={(e) => e.pointerType === "mouse" && !dim && setHover(d.id)}
                      onClick={() => !dim && choose(d.id)}
                    />
                  );
                })}
              {view === "province" &&
                !zoom &&
                PROVINCES.map((pr) => {
                  const on = focus === pr.id;
                  return (
                    <path
                      key={pr.id}
                      d={PROVINCE_PATHS[pr.id].d}
                      fill={colour(provValues[pr.id] ?? 0, maxProv)}
                      stroke={on ? "#ffffff" : "#0a2347"}
                      strokeWidth={on ? 2.2 : 1}
                      vectorEffect="non-scaling-stroke"
                      className="cursor-pointer transition-[fill] duration-300"
                      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(pr.id)}
                      onClick={() => {
                        setZoom(pr.id);
                        setPicked(pr.id);
                        setHover(null);
                      }}
                    />
                  );
                })}
              {/* province borders, always on top */}
              {PROVINCES.map((pr) => (
                <path
                  key={`b-${pr.id}`}
                  d={PROVINCE_PATHS[pr.id].d}
                  fill="none"
                  stroke="#e8f0fa"
                  strokeOpacity={zoom && pr.id !== zoom ? 0.15 : 0.55}
                  strokeWidth={1.2}
                  vectorEffect="non-scaling-stroke"
                  pointerEvents="none"
                />
              ))}
            </g>
          </svg>
        )}

        {info && (
          <div
            className="pointer-events-none absolute right-0 top-0 w-[min(15rem,60%)] rounded-xl bg-white p-3 text-slate-900 shadow-lift sm:right-1 sm:top-1"
            aria-live="polite"
            data-testid="map-info"
          >
            <p className="text-sm font-bold leading-snug text-blue-950">{info.title}</p>
            <p className="mt-1 text-2xl font-extrabold leading-none text-[#b5232f]">{fmt(info.value, lang)}</p>
            <p className="mt-1 text-[11px] text-slate-600">
              {metric === "new" ? (ne ? "पहिलो पटकको श्रम स्वीकृति" : "first-time labour approvals") : ne ? "श्रम स्वीकृति" : "labour approvals"}
            </p>
            <p className="mt-1.5 text-xs text-slate-800">
              {ne ? `पुरुष ${fmt(info.male, lang)} · महिला ${fmt(info.female, lang)}` : `Men ${fmt(info.male, lang)} · Women ${fmt(info.female, lang)}`}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">{info.rank}</p>
          </div>
        )}
      </div>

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
                  setPicked(id);
                  if (id) {
                    setView("district");
                    setZoom(DIST.get(id)!.province);
                  }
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
                  {sorted.map((r, i) => {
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
