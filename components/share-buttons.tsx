"use client";
import { useEffect, useState } from "react";
import { useLang } from "./lang";
import { LinkIcon } from "./icons";

/** Send the short summary to family: WhatsApp, and the phone's own share sheet when it has one. */
export function ShareButtons({ text, url }: { text: string; url?: string | null }) {
  const { lang } = useLang();
  const ne = lang === "ne";
  const [canShare, setCanShare] = useState(false);
  useEffect(() => {
    // Only known after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);
  const message = url ? `${text}\n${url}` : text;
  return (
    <div className="flex flex-wrap items-center gap-2.5 print:hidden" data-testid="share-buttons">
      <a
        href={`https://wa.me/?text=${encodeURIComponent(message)}`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-emerald-700 bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
      >
        <LinkIcon className="h-5 w-5" />
        <span>{ne ? "WhatsApp मा पठाउनुहोस्" : "Send on WhatsApp"}</span>
      </a>
      {canShare && (
        <button
          type="button"
          onClick={() => navigator.share({ text: message }).catch(() => {})}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50"
        >
          <LinkIcon className="h-5 w-5" />
          <span>{ne ? "अरू तरिकाले पठाउनुहोस्" : "Share another way"}</span>
        </button>
      )}
    </div>
  );
}
