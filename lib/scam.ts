import { SOURCES } from "./sources";
import type { Bi } from "./types";

/**
 * "Is my permit or job offer a scam?" Seven yes/no questions. Each warning sign is tied to a provision of the
 * Foreign Employment Act 2064 or to something DoFE publishes. The tool never says a permit IS genuine:
 * only DoFE can confirm that. It reports warning signs and the official ways to check.
 */
export type ScamQ = {
  id: string;
  q: Bi;
  /** the answer that is a warning sign */
  bad: "yes" | "no";
  severity: "high" | "medium";
  title: Bi;
  why: Bi;
  source: { label: string; url: string };
};

export const SCAM_QUESTIONS: ScamQ[] = [
  {
    id: "NO_LICENCE",
    q: {
      ne: "के तपाईंले एजेन्सीको नाम वा इजाजत नम्बर यस साइटको एजेन्सी खोजमा हेर्नुभयो र भेटियो (सक्रिय देखियो)?",
      en: "Did you search the agency's name or licence number in the agency search on this site, and was it found as ACTIVE?",
    },
    bad: "no",
    severity: "high",
    title: { ne: "एजेन्सी सक्रिय इजाजतवालाको रूपमा पुष्टि भएको छैन", en: "The agency is not confirmed as an active licensee" },
    why: {
      ne: "इजाजत बिना वैदेशिक रोजगार व्यवसाय गर्ने, पैसा लिने वा झुटो आश्वासन दिनेलाई ३ देखि ७ वर्ष कैद र रु ३–५ लाख जरिबाना हुन सक्छ (दफा १०, ४३)। पहिले एजेन्सी जाँच्नुहोस्।",
      en: "Running foreign-employment business without a licence, collecting money or giving false assurances is punishable by 3 to 7 years in prison and a fine of NPR 300,000 to 500,000 (Foreign Employment Act 2007, sections 10 and 43). Check the agency first.",
    },
    source: SOURCES.act,
  },
  {
    id: "BEFORE_PREREQS",
    q: {
      ne: "के तपाईंलाई श्रम स्वीकृति वा भिसा तपाईंले स्वास्थ्य परीक्षण, अभिमुखीकरण तालिम र बीमा गर्नुअघि नै दिइयो वा देखाइयो?",
      en: "Were you shown or given a labour permit or visa BEFORE your medical test, orientation training and insurance were done?",
    },
    bad: "yes",
    severity: "high",
    title: { ne: "आवश्यक प्रक्रिया पूरा हुनुअघि नै 'परमिट' दिइयो", en: "A 'permit' appeared before the required steps were done" },
    why: {
      ne: "ऐन अनुसार एजेन्सीले अभिमुखीकरण तालिम, स्वास्थ्य र बीमा प्रमाणपत्र, दुवै सम्झौता र रकमको रसिद/बैंक भौचर विभागमा पेश गरेपछि मात्र विभागले श्रम स्वीकृतिको स्टिकर लगाउँछ (दफा १९)। त्यसअघि देखाइएको 'परमिट' शंकास्पद हो।",
      en: "Under the Act the Department puts the labour-permission sticker on the passport only after the agency submits the orientation, health and insurance certificates, both contracts and the payment receipt or bank voucher (section 19). A 'permit' shown before that is suspicious.",
    },
    source: SOURCES.act,
  },
  {
    id: "ONLY_COPY",
    q: {
      ne: "के तपाईंलाई परमिट फोटो, स्क्रिनसट वा PDF मात्र पठाइयो (विभागको आफ्नै खातामा देखाइएको छैन)?",
      en: "Was the permit only sent to you as a photo, screenshot or PDF, and you cannot see it in your own DoFE account?",
    },
    bad: "yes",
    severity: "high",
    title: { ne: "परमिट फोटो/PDF मात्र हो, विभागको खातामा पुष्टि छैन", en: "The permit is only a photo or PDF, with no confirmation in DoFE's system" },
    why: {
      ne: "फोटो र PDF सजिलै नक्कली बनाइन्छ। विभागले नै श्रम स्वीकृति जारी गर्छ (दफा १९)। आफ्नै पासपोर्ट नम्बरले feims.dofe.gov.np मा लगइन गरेर वा विभागमा फोन गरेर पुष्टि गर्नुहोस्। हामीले परमिटको नम्बर सार्वजनिक रूपमा जाँच्ने कुनै विभागीय सेवा फेला पारेनौं।",
      en: "Photos and PDFs are easy to fake. The Department itself issues the permit (section 19). Confirm it by logging in with your own passport number at feims.dofe.gov.np or by calling DoFE. We found no public DoFE tool that checks a permit by its number.",
    },
    source: SOURCES.dofeFeims,
  },
  {
    id: "NO_RECEIPT",
    q: {
      ne: "के तपाईंले नगद वा कसैको व्यक्तिगत खातामा पैसा तिर्नुभयो, वा रसिद/बैंक भौचर पाउनुभएन?",
      en: "Did you pay in cash or to a personal account, or without getting a receipt or bank voucher?",
    },
    bad: "yes",
    severity: "high",
    title: { ne: "रसिद वा बैंक भौचर बिना भुक्तानी", en: "Payment without a receipt or bank voucher" },
    why: {
      ne: "एजेन्सीले हरेक भुक्तानीको रसिद दिनुपर्छ (दफा २४) र श्रम स्वीकृतिका लागि रसिद वा बैंक भौचर पेश गर्नुपर्छ (दफा १९)। रसिद नभए उजुरी गर्न र पैसा फिर्ता माग्न गाह्रो हुन्छ।",
      en: "An agency must give a receipt for every payment (section 24) and submit the receipt or bank voucher for the permit (section 19). Without one, it is hard to complain or get your money back.",
    },
    source: SOURCES.act,
  },
  {
    id: "TOURIST_VISA",
    q: {
      ne: "के तपाईंलाई भिजिट/पर्यटक भिसामा पठाउने, 'श्रम स्वीकृति चाहिँदैन' वा 'सिधै भिसा' भनिएको छ?",
      en: "Are you being told to travel on a visit or tourist visa, or that you 'do not need a labour permit' or will get a 'direct visa'?",
    },
    bad: "yes",
    severity: "high",
    title: { ne: "श्रम स्वीकृति बेगरको यात्राको प्रस्ताव", en: "An offer to travel without a labour permit" },
    why: {
      ne: "वैदेशिक रोजगारमा जान विभागको स्वीकृति चाहिन्छ: एजेन्सीमार्फत (दफा १९) वा व्यक्तिगत रूपमा विभागमा आवेदन दिएर (दफा २१)। इजाजतवाला एजेन्सीले व्यक्तिगत आधारमा कामदार पठाउन पाउँदैन (दफा २१(३))।",
      en: "Going for foreign employment needs the Department's approval: through an agency (section 19) or by applying to the Department yourself (section 21). A licensed agency may not send workers on a 'personal basis' (section 21(3)).",
    },
    source: SOURCES.act,
  },
  {
    id: "SHARED_LOGIN",
    q: {
      ne: "के कसैले तपाईंको FEIMS पासवर्ड/OTP मागे वा तपाईंको खातामा आफैं लगइन गरिदिए?",
      en: "Did anyone ask for your FEIMS password or OTP, or log in to your DoFE account for you?",
    },
    bad: "yes",
    severity: "high",
    title: { ne: "तपाईंको विभागीय खाताको पासवर्ड अरूलाई दिइयो", en: "Your DoFE account login is in someone else's hands" },
    why: {
      ne: "FEIMS तपाईंको आफ्नै पासपोर्ट नम्बरमा दर्ता हुने खाता हो। पासवर्ड वा OTP अरूलाई दिए उसले तपाईंको नाममा झुटा कागज बनाउन सक्छ। पासवर्ड बदल्नुहोस् र विभागमा जानकारी दिनुहोस्।",
      en: "FEIMS is the account registered on your own passport number. If someone has your password or OTP they can act in your name. Change the password and tell DoFE.",
    },
    source: SOURCES.feimsGuide,
  },
  {
    id: "CAN_LOGIN",
    q: {
      ne: "के तपाईं आफ्नो पासपोर्ट नम्बरले feims.dofe.gov.np मा आफैं लगइन गरी आफ्नो विवरण हेर्न सक्नुहुन्छ?",
      en: "Can you log in yourself to feims.dofe.gov.np with your own passport number and see your own record?",
    },
    bad: "no",
    severity: "medium",
    title: { ne: "तपाईं आफैं विभागको प्रणालीमा आफ्नो विवरण हेर्न सक्नुहुन्न", en: "You cannot see your own record in DoFE's system yourself" },
    why: {
      ne: "श्रमिकले आफ्नो पासपोर्ट नम्बर र इमेलले FEIMS मा आफ्नै खाता खोल्न सक्छ। आफ्नै खाता नभएको वा लगइन गर्न नसकेको अवस्थामा एजेन्टले के गर्दैछ भन्ने तपाईंलाई थाहा हुँदैन। विभागमा सोध्नुहोस्।",
      en: "A worker can register their own FEIMS account with their passport number and email. If you have no account or cannot log in, you cannot see what the agent is doing in your name. Ask DoFE.",
    },
    source: SOURCES.feimsGuide,
  },
];

export type ScamAnswers = Record<string, "yes" | "no" | "unsure" | undefined>;
/**
 * "Not sure" is never treated as a safe answer: it cannot give a "none" result, because a person who does not know
 * has not confirmed anything. It raises the level to "check" and lists what to find out.
 */
export function scamResult(answers: ScamAnswers) {
  const hits = SCAM_QUESTIONS.filter((q) => answers[q.id] === q.bad);
  const unsure = SCAM_QUESTIONS.filter((q) => answers[q.id] === "unsure");
  const unanswered = SCAM_QUESTIONS.filter((q) => !answers[q.id]).length;
  const level: "stop" | "check" | "none" = hits.some((h) => h.severity === "high") ? "stop" : hits.length || unsure.length ? "check" : "none";
  return { hits, unsure, level, unanswered };
}
