import { SOURCES } from "./sources";
import type { Bi } from "./types";

/**
 * "Know before you go": six one-minute lessons for workers before they leave, with a short quiz.
 * Every fact here is one the app already states elsewhere with the same source (the rules engine in lib/rules.ts and
 * the permit check in lib/scam.ts), so the lessons never claim more than the checks do.
 */
export type Lesson = {
  id: string;
  title: Bi;
  body: Bi;
  source: { label: string; url: string };
  quiz: { question: Bi; options: Bi[]; answer: number; explain: Bi };
};

// Written with the right answer first; ROTATE then moves it, so the quiz is not "always pick the first one".
const WRITTEN: Lesson[] = [
  {
    id: "agency",
    title: { ne: "१. इजाजत भएको एजेन्सी मात्र", en: "1. Only a licensed agency" },
    body: {
      ne: "कुनै पनि पैसा तिर्नुअघि एजेन्सीको नाम वा इजाजत नम्बर वैदेशिक रोजगार विभागको दर्ता सूचीमा खोज्नुहोस्। सक्रिय (Active) देखिनुपर्छ। रक्षाको एजेन्सी खोजले त्यही सूची प्रयोग गर्छ।",
      en: "Before you pay anything, search the agency's name or licence number in the Department of Foreign Employment's register. It must show as Active. Raksha's agency search uses that register.",
    },
    source: SOURCES.dofeRegister,
    quiz: {
      question: { ne: "एजेन्टलाई पैसा दिनुअघि के जाँच्ने?", en: "What should you check before paying an agent?" },
      options: [
        { ne: "एजेन्सी विभागको दर्ता सूचीमा सक्रिय छ कि छैन", en: "That the agency is Active in DoFE's register" },
        { ne: "एजेन्टको अफिस राम्रो छ कि छैन", en: "That the agent has a smart office" },
        { ne: "साथीले पहिले त्यो एजेन्ट प्रयोग गरेका छन् कि छैनन्", en: "That a friend used the same agent before" },
      ],
      answer: 0,
      explain: {
        ne: "राम्रो अफिस वा साथीको सिफारिसले इजाजत प्रमाणित गर्दैन। विभागको दर्ता सूचीले मात्र गर्छ।",
        en: "A smart office or a friend's word does not prove a licence. Only DoFE's register does.",
      },
    },
  },
  {
    id: "fees",
    title: { ne: "२. सेवा शुल्कको सीमा", en: "2. The fee limit" },
    body: {
      ne: "मलेसिया, कतार, साउदी अरब, यूएई, कुवेत, बहराइन र ओमानका लागि निःशुल्क भिसा, निःशुल्क टिकट नीति लागू छ: भिसा र हवाई टिकट रोजगारदाताले तिर्छ, र एजेन्सीले लिन पाउने सेवा शुल्क बढीमा रु १०,००० हो।",
      en: "For Malaysia, Qatar, Saudi Arabia, UAE, Kuwait, Bahrain and Oman, the free-visa free-ticket policy applies: the employer pays the visa and the air ticket, and the agency's service charge is at most NPR 10,000.",
    },
    source: SOURCES.freeVisa,
    quiz: {
      question: {
        ne: "तपाईं कतार जाँदै हुनुहुन्छ। एजेन्टले सेवा शुल्क रु ८५,००० माग्यो। यो ठीक हो?",
        en: "You are going to Qatar. The agent asks for an NPR 85,000 service charge. Is that allowed?",
      },
      options: [
        { ne: "होइन, सीमा रु १०,००० हो", en: "No, the limit is NPR 10,000" },
        { ne: "हो, रसिद दिए ठीक छ", en: "Yes, if they give a receipt" },
        { ne: "हो, एजेन्सीले जति पनि लिन सक्छ", en: "Yes, an agency can charge any amount" },
      ],
      answer: 0,
      explain: {
        ne: "कतार निःशुल्क भिसा नीतिका सात देशमध्ये एक हो। सीमाभन्दा बढी लिनु रसिद दिए पनि ठीक होइन।",
        en: "Qatar is one of the seven free-visa countries. Charging above the limit is not allowed, even with a receipt.",
      },
    },
  },
  {
    id: "receipt",
    title: { ne: "३. हरेक भुक्तानीको रसिद", en: "3. A receipt for every payment" },
    body: {
      ne: "एजेन्सीले करारमा तोकिएको रकम मात्र लिन सक्छ र हरेक भुक्तानीको रसिद दिनुपर्छ (वैदेशिक रोजगार ऐन २०६४, दफा २४)। रसिद नभए उजुरी गर्न र पैसा फिर्ता माग्न गाह्रो हुन्छ।",
      en: "An agency may collect only the amount in the contract and must give a receipt for every payment (Foreign Employment Act 2007, section 24). Without a receipt it is hard to complain or get your money back.",
    },
    source: SOURCES.act,
    quiz: {
      question: { ne: "तपाईंले एजेन्सीलाई नगद तिर्नुभयो। के लिनुपर्छ?", en: "You paid the agency in cash. What must you get?" },
      options: [
        { ne: "भुक्तानीको रसिद", en: "A receipt for the payment" },
        { ne: "केही चाहिँदैन", en: "Nothing" },
        { ne: "एजेन्टको फोटो", en: "A photo of the agent" },
      ],
      answer: 0,
      explain: {
        ne: "ऐनले हरेक भुक्तानीको रसिद अनिवार्य गरेको छ। रसिद तपाईंको प्रमाण हो।",
        en: "The Act requires a receipt for every payment. The receipt is your proof.",
      },
    },
  },
  {
    id: "contract",
    title: { ne: "४. सम्झौता नै प्रमाण हो", en: "4. The contract is what counts" },
    body: {
      ne: "सम्झौता तपाईंले स्पष्ट बुझ्ने गरी तयार हुनुपर्छ र भनिएको कुरासँग मिल्नुपर्छ (दफा २५)। मौखिक वाचा सम्झौतामा नलेखिए प्रमाण हुँदैन। हस्ताक्षरअघि तलब, काम र घण्टा मिलाउनुहोस्।",
      en: "The contract must be made clear to you and should match what you were promised (section 25). A verbal promise that is not in the contract is hard to prove. Check the wage, the job and the hours before you sign.",
    },
    source: SOURCES.act,
    quiz: {
      question: {
        ne: "एजेन्टले मासिक १,८०० रिङ्गिट भन्यो, तर सम्झौतामा १,२०० लेखिएको छ। कुन लागू हुन्छ?",
        en: "The agent promised 1,800 ringgit a month, but the contract says 1,200. Which one counts?",
      },
      options: [
        { ne: "सम्झौतामा लेखिएको: हस्ताक्षरअघि सच्याउन लगाउनुहोस्", en: "The contract: get it corrected before you sign" },
        { ne: "एजेन्टले भनेको कुरा", en: "What the agent said" },
        { ne: "दुवै होइन", en: "Neither" },
      ],
      answer: 0,
      explain: {
        ne: "लेखिएको सम्झौता प्रमाण हो। फरक भए हस्ताक्षर नगर्नुहोस्।",
        en: "The written contract is the proof. If it differs, do not sign it.",
      },
    },
  },
  {
    id: "passport",
    title: { ne: "५. पासपोर्ट आफैंसँग", en: "5. Keep your passport" },
    body: {
      ne: "पासपोर्ट सधैं तपाईंसँगै रहनुपर्छ। रोजगारदाता वा एजेन्टले पासपोर्ट राख्नु अन्तर्राष्ट्रिय श्रम संगठनले जबरजस्ती श्रमको संकेत मानेको छ।",
      en: "Your passport stays with you. The International Labour Organization counts an employer or agent keeping your passport as a sign of forced labour.",
    },
    source: SOURCES.forcedLabour,
    quiz: {
      question: {
        ne: "रोजगारदाताले 'सुरक्षाका लागि' तपाईंको पासपोर्ट राख्छु भन्यो। के हो यो?",
        en: "The employer says they will keep your passport 'for safekeeping'. What is this?",
      },
      options: [
        { ne: "चेतावनीको संकेत: पासपोर्ट आफैं राख्नुहोस्", en: "A warning sign: keep your passport yourself" },
        { ne: "सामान्य कुरा", en: "Normal practice" },
        { ne: "राम्रो सेवा", en: "A helpful service" },
      ],
      answer: 0,
      explain: {
        ne: "पासपोर्ट अरूले राख्दा तपाईं काम छोड्न वा घर फर्कन सक्नुहुन्न। यो जबरजस्ती श्रमको संकेत हो।",
        en: "If someone else holds your passport, you cannot leave the job or go home. It is a sign of forced labour.",
      },
    },
  },
  {
    id: "complain",
    title: { ne: "६. परमिट र उजुरी", en: "6. Your permit, and where to complain" },
    body: {
      ne: "अभिमुखीकरण तालिम, स्वास्थ्य परीक्षण, बीमा र रसिद पेश भएपछि मात्र विभागले श्रम स्वीकृति दिन्छ (दफा १९)। ठगिएमा ujuri.dofe.gov.np मा वा टोल फ्री ११४० मा उजुरी गर्नुहोस्; सामान्यतया एक वर्षको हद छ (दफा ६०)।",
      en: "DoFE gives labour permission only after your orientation training, medical test, insurance and payment receipt are submitted (section 19). If you are cheated, complain at ujuri.dofe.gov.np or call toll free 1140; the usual limit is one year (section 60).",
    },
    source: SOURCES.dofeComplaints,
    quiz: {
      question: { ne: "एजेन्सीले ठग्यो भने कहाँ उजुरी गर्ने?", en: "If an agency cheats you, where can you complain?" },
      options: [
        { ne: "वैदेशिक रोजगार विभाग: ujuri.dofe.gov.np वा टोल फ्री ११४०", en: "DoFE: ujuri.dofe.gov.np or toll free 1140" },
        { ne: "कतै पनि उजुरी गर्न मिल्दैन", en: "Nowhere, nothing can be done" },
        { ne: "एजेन्टलाई नै", en: "To the same agent" },
      ],
      answer: 0,
      explain: {
        ne: "विभागले उजुरी लिन्छ। रसिद र सम्झौता साथमा राख्नुहोस्।",
        en: "DoFE takes complaints. Keep your receipts and contract with you.",
      },
    },
  },
];

const ROTATE = [1, 0, 2, 1, 2, 0];
const rotate = (l: Lesson, k: number): Lesson => {
  const n = l.quiz.options.length;
  const options = l.quiz.options.map((_, i) => l.quiz.options[(i - k + n) % n]);
  return { ...l, quiz: { ...l.quiz, options, answer: (l.quiz.answer + k) % n } };
};
export const LESSONS: Lesson[] = WRITTEN.map((l, i) => rotate(l, ROTATE[i] ?? 0));

/** Number of correct answers. */
export function score(answers: (number | null)[]): number {
  return LESSONS.reduce((n, l, i) => n + (answers[i] === l.quiz.answer ? 1 : 0), 0);
}
