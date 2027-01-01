import { FREE_VISA_COUNTRIES } from "./countries";
import { destinationOf } from "./destinations";
import { SERVICE_CHARGE_CAP_NPR, SOURCES } from "./sources";
import type { Bi } from "./types";

/**
 * "Going to UAE? Before you sign": the checks shown when a destination is chosen on the home-page map.
 * Only rules the contract check already applies, each with the same source, so the map never says more than the
 * rules engine (lib/rules.ts) does:
 * - the seven free-visa free-ticket countries: the employer pays the visa and ticket, and the service charge is capped;
 * - any other country: it is not on that list, so the fee limit must be confirmed with DoFE (no cap is claimed);
 * - every country: the passport stays with the worker, and the agency's licence is checked.
 */
export type DestinationCheck = { id: string; text: Bi; source: { label: string; url: string } };

const cap = SERVICE_CHARGE_CAP_NPR.toLocaleString("en-US");
const capNe = cap.replace(/[0-9]/g, (d) => "०१२३४५६७८९"[Number(d)]);

/** True for Malaysia, Qatar, Saudi Arabia, UAE, Kuwait, Bahrain and Oman. */
export function isFreeVisaDestination(countryId: string): boolean {
  const en = destinationOf(countryId).en;
  return (FREE_VISA_COUNTRIES as readonly string[]).includes(en);
}

export function destinationChecks(countryId: string): DestinationCheck[] {
  const always: DestinationCheck[] = [
    {
      id: "passport",
      text: {
        ne: "पासपोर्ट सधैं तपाईंसँगै रहनुपर्छ। रोजगारदाता वा एजेन्टले राख्नु जबरजस्ती श्रमको संकेत हो।",
        en: "Your passport stays with you. An employer or agent keeping it is a sign of forced labour.",
      },
      source: SOURCES.forcedLabour,
    },
    {
      id: "agency",
      text: {
        ne: "पैसा तिर्नुअघि एजेन्सीको इजाजत विभागको दर्ता सूचीमा सक्रिय छ कि छैन जाँच्नुहोस्।",
        en: "Before paying anything, check that the agency's licence is active in DoFE's register.",
      },
      source: SOURCES.dofeRegister,
    },
  ];
  if (isFreeVisaDestination(countryId)) {
    return [
      {
        id: "free-visa",
        text: {
          ne: "निःशुल्क भिसा, निःशुल्क टिकट नीति अनुसार भिसा र हवाई टिकटको खर्च रोजगारदाताले तिर्छ।",
          en: "Under the free-visa free-ticket policy, the employer pays for the visa and the air ticket.",
        },
        source: SOURCES.freeVisa,
      },
      {
        id: "fee-cap",
        text: {
          ne: `एजेन्सीले लिन पाउने सेवा शुल्क बढीमा रु ${capNe} हो। बढी मागे रसिद माग्नुहोस् र विभागमा उजुरी गर्नुहोस्।`,
          en: `The agency's service charge is at most NPR ${cap}. If asked for more, ask for a receipt and complain to DoFE.`,
        },
        source: SOURCES.freeVisa,
      },
      ...always,
    ];
  }
  const special = countrySpecific(countryId);
  return [
    {
      id: "not-free-visa",
      text: {
        ne: "यो देश निःशुल्क भिसा, निःशुल्क टिकट नीतिका सात देशमा पर्दैन। कति शुल्क कानूनी हो, विभागसँग यकिन गर्नुहोस्।",
        en: "This country is not one of the seven free-visa free-ticket countries. Confirm with DoFE what fee is legal.",
      },
      source: SOURCES.freeVisaPost,
    },
    ...special,
    ...always,
  ];
}
/** Only what an official page says, in hedged words: which route a country's jobs normally come through. */
function countrySpecific(countryId: string): DestinationCheck[] {
  if (countryId === "south-korea")
    return [
      {
        id: "eps-korea",
        text: {
          ne: "दक्षिण कोरियाको काम सामान्यतया सरकारी ईपीएस प्रणालीबाट हुन्छ, जुन वैदेशिक रोजगार विभागको ईपीएस कोरिया शाखाले चलाउँछ। एजेन्टलाई पैसा तिर्नुअघि ईपीएस नेपालसँग यकिन गर्नुहोस्।",
          en: "Jobs in South Korea are normally arranged through the government's EPS system, run by DoFE's EPS Korea Section. Before paying an agent, confirm with EPS Nepal.",
        },
        source: SOURCES.epsKorea,
      },
    ];
  if (countryId === "japan")
    return [
      {
        id: "japan-ssw",
        text: {
          ne: "नेपाल र जापानले विशेष दक्ष कामदारबारे सहकार्य सम्झौता गरेका छन्, जसको उद्देश्य खराब मध्यस्थकर्ता हटाउनु हो। एजेन्सी र माग पत्र स्वीकृत छ कि छैन, विभागसँग यकिन गर्नुहोस्।",
          en: "Nepal and Japan signed a cooperation memorandum on specified skilled workers, aimed at removing bad intermediaries. Confirm with DoFE that the agency and the demand letter are approved.",
        },
        source: SOURCES.japanSsw,
      },
    ];
  return [];
}
