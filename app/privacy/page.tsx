"use client";
import Link from "next/link";
import { useLang } from "@/components/lang";

type Item = { ne: React.ReactNode; en: React.ReactNode };

const SECTIONS: { title: { ne: string; en: string }; items: Item[] }[] = [
  {
    title: { ne: "तपाईंको फाइलमा के हुन्छ", en: "What happens to your file" },
    items: [
      {
        ne: "फाइल सर्भरको मेमोरीमा मात्र रहन्छ, एउटै अनुरोधको समयसम्म। यसलाई डिस्क वा भण्डारणमा लेखिँदैन।",
        en: "The file lives in the server's memory for one request. It is never written to disk or to storage.",
      },
      {
        ne: "पढ्नका लागि फाइल अमेजन बेडरकमा पठाइन्छ (अमेरिकाको us-east-1 क्षेत्र)। अन्य भाषाको सम्झौताका लागि पेजहरू तीन अलग मोडेलमा पठाइन्छ, ती पनि अमेजन बेडरकमार्फत चल्छन्।",
        en: "To read it, the file is sent to Amazon Bedrock (US region us-east-1). Contracts in other languages are sent to three separate models, which also run through Amazon Bedrock.",
      },
      {
        ne: (
          <>
            एडब्ल्यूएसका अनुसार बेडरकले तपाईंका इनपुट वा आउटपुट मोडेल प्रदायकसँग बाँड्दैन र मोडेल तालिमका लागि प्रयोग गर्दैन (
            <a className="underline" href="https://repost.aws/knowledge-center/amazon-bedrock-model-data-use" target="_blank" rel="noreferrer">AWS</a>
            )।
          </>
        ),
        en: (
          <>
            According to AWS, Bedrock does not share your inputs or outputs with model providers and does not use them to train models (
            <a className="underline" href="https://repost.aws/knowledge-center/amazon-bedrock-model-data-use" target="_blank" rel="noreferrer">AWS</a>
            ).
          </>
        ),
      },
    ],
  },
  {
    title: { ne: "के सुरक्षित गरिन्छ", en: "What is saved" },
    items: [
      {
        ne: "साइन इन गरेको अवस्थामा नतिजा मात्र: निकालिएका सर्त, रातो झण्डा, प्रश्न, उजुरी पत्रको मस्यौदा, तपाईंले लेखेको भनिएको कुरा (भए), र शीर्षक। अन्य भाषाको सम्झौताको अंग्रेजी अनुवाद पनि तपाईंको नतिजासँगै सुरक्षित हुन्छ।",
        en: "When you are signed in, only the result: the extracted terms, red flags, questions, the draft letter, what the agent told you (if you typed it) and a title. For a contract in another language, the English translation is saved with your result too.",
      },
      {
        ne: "तपाईंको इमेल र पासवर्ड (कूटबद्ध) एम्प्लिफाइको साइन-इन प्रणालीमा रहन्छ।",
        en: "Your email and password (hashed) are held by Amplify's sign-in system.",
      },
      {
        ne: "सामान्य साइट लगमा (गोप्य रूपमा नमुना लिइएको) आईपी ठेगाना, पृष्ठको नाम र स्थिति कोड हुन्छ। त्यसमा फाइल वा सम्झौताको पाठ हुँदैन।",
        en: "Standard site logs (sampled) hold an IP address, the page path and a status code. They do not contain files or contract text.",
      },
      {
        ne: "खाता बिना जाँच गर्दा नतिजा सुरक्षित गरिँदैन। दैनिक सीमा गन्न तपाईंको नेटवर्क ठेगाना र मितिको एकतर्फी कोड (ह्यास) मात्र राखिन्छ, जसबाट ठेगाना पत्ता लाग्दैन। यो दुई दिनमा मेटिन्छ।",
        en: "A check without an account is not saved. To count the daily limit, only a one-way code (a hash) of your network address and the date is kept; the address cannot be recovered from it. It is deleted after two days.",
      },
    ],
  },
  {
    title: { ne: "को हेर्न सक्छ", en: "Who can see it" },
    items: [
      {
        ne: "तपाईंको नतिजा तपाईंले मात्र हेर्न सक्नुहुन्छ। डाटाबेसको नियमले अर्को प्रयोगकर्तालाई रोक्छ।",
        en: "Only you can see your results. Database rules (row level security) stop other users from reading them.",
      },
      {
        ne: "तपाईंले सेयर लिङ्क बनाउनुभयो भने लिङ्क पाउने जो कोहीले नतिजा हेर्न सक्छ, सम्पादन गर्न सक्दैन। अनुवाद पाठ र तपाईंको पहिचान त्यसमा देखिँदैन। लिङ्क कुनै पनि बेला बन्द गर्न सकिन्छ।",
        en: "If you create a share link, anyone with the link can view the result, read-only. The translation text and your identity are not included. You can turn the link off at any time.",
      },
    ],
  },
  {
    title: { ne: "मेटाउने", en: "Deleting" },
    items: [
      {
        ne: "“मेरा नतिजा” मा गएर कुनै नतिजा खोल्नुहोस् र तल “मेटाउनुहोस्” थिच्नुहोस्। नतिजा र यसको सेयर लिङ्क सधैँका लागि हट्छ।",
        en: "Open any result under “My results” and press “Delete” at the bottom. The result and its share link are removed for good.",
      },
      {
        ne: "आफ्नो खाता नै हटाउन चाहनुभए GitHub मा सम्पर्क गर्नुहोस्; अहिले खाता हटाउने बटन छैन।",
        en: "To remove your account itself, contact us through GitHub. There is no delete-account button yet.",
      },
    ],
  },
  {
    title: { ne: "सीमा", en: "Limits" },
    items: [
      {
        ne: "यो परियोजना प्रतियोगिताका लागि बनेको हो। नतिजा मेटाउनुभएन भने सुरक्षित रहन्छन्; स्वचालित मेटाउने समय तोकिएको छैन।",
        en: "This is a competition project. Results stay until you delete them; there is no automatic expiry yet.",
      },
      {
        ne: "आफ्नै सम्झौता मात्र राख्नुहोस्। अरूको पासपोर्ट वा व्यक्तिगत कागजात नराख्नुहोस्।",
        en: "Upload only your own contract. Do not upload other people's passports or personal documents.",
      },
    ],
  },
];

export default function Privacy() {
  const { lang } = useLang();
  const ne = lang === "ne";
  return (
    <div className="space-y-6">
      <div>
        <h1 className="section-title">{ne ? "गोपनीयता" : "Privacy"}</h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          {ne
            ? "सम्झौतामा व्यक्तिगत कुरा हुन सक्छन्। यहाँ स्पष्ट लेखिएको छ, तपाईंको फाइल र नतिजामा के हुन्छ।"
            : "A contract can hold personal details. This page says plainly what happens to your file and your results."}
        </p>
      </div>
      {SECTIONS.map((s) => (
        <section key={s.title.en} className="card p-5 sm:p-6">
          <h2 className="text-lg font-extrabold text-slate-950">{ne ? s.title.ne : s.title.en}</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-700">
            {s.items.map((it, i) => (
              <li key={i}>{ne ? it.ne : it.en}</li>
            ))}
          </ul>
        </section>
      ))}
      <p className="text-sm text-slate-500">
        {ne ? "यो कानूनी सल्लाह होइन। " : "This is not legal advice. "}
        <Link href="/rules" className="font-semibold text-blue-800 underline">
          {ne ? "नियम र स्रोत" : "Rules and sources"}
        </Link>
      </p>
    </div>
  );
}
