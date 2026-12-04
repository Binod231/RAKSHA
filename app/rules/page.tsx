"use client";
import { SOURCES, SERVICE_CHARGE_CAP_NPR } from "@/lib/sources";
import { useLang } from "@/components/lang";

export default function Rules() {
  const { lang } = useLang();
  const en = lang === "en";
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
          {en ? "Rules and sources" : "नियम र स्रोत"}
        </h1>
        <p className="mt-2.5 text-slate-700">
          {en
            ? "The AI only reads the document and extracts facts. Fixed rules written in code decide every red flag, and each one shows its source. Rules were checked on 3 December 2026. Fee limits and phone numbers can change: confirm them with the Department of Foreign Employment."
            : "एआईले कागज पढेर तथ्य निकाल्छ मात्र। हरेक रातो झण्डा कोडमा लेखिएका निश्चित नियमले निर्धारण गर्छ, र स्रोत देखाइन्छ। नियमहरू २०२६ डिसेम्बर ३ मा जाँचिएका हुन्। शुल्क सीमा र फोन नम्बर परिवर्तन हुन सक्छ: वैदेशिक रोजगार विभागसँग यकिन गर्नुहोस्।"}
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
        <h2 className="mb-3 text-xl font-extrabold tracking-tight text-slate-950">
          {en ? "How decisions are made" : "निर्णय कसरी गरिन्छ"}
        </h2>
        <ul className="list-disc space-y-2.5 pl-6 text-slate-800">
          <li>
            {en
              ? `Free-visa free-ticket policy (July 2015): for Malaysia, Qatar, Saudi Arabia, UAE, Kuwait, Bahrain and Oman the employer pays the visa and air ticket, and the agency's service charge is at most NPR ${SERVICE_CHARGE_CAP_NPR.toLocaleString("en-US")}.`
              : `निःशुल्क भिसा, निःशुल्क टिकट नीति (जुलाई २०१५): मलेसिया, कतार, साउदी अरब, यूएई, कुवेत, बहराइन र ओमानका लागि भिसा र हवाई टिकट रोजगारदाताले तिर्छ, र एजेन्सीको सेवा शुल्क बढीमा रु ${SERVICE_CHARGE_CAP_NPR.toLocaleString("en-US")}।`}
          </li>
          <li>
            {en
              ? "Foreign Employment Act 2064 (2007): sections 10, 11 (licence), 24 (fees and receipts), 25 (contract in Nepali, certified by DoFE), 35 and 36 (complaints), 43 and 53 (offences), 60 (one-year limit), 64 (Tribunal)."
              : "वैदेशिक रोजगार ऐन २०६४: दफा १०, ११ (इजाजत), २४ (शुल्क र रसिद), २५ (नेपालीमा सम्झौता), ३५, ३६ (उजुरी), ४३, ५३ (सजाय), ६० (एक वर्षको हद), ६४ (न्यायाधिकरण)।"}
          </li>
          <li>
            {en
              ? "ILO indicators of forced labour: keeping a worker's passport, penalties for leaving, excessive overtime."
              : "ILO का जबरजस्ती श्रमका संकेतक: पासपोर्ट राख्नु, काम छाड्दा जरिबाना, अत्यधिक ओभरटाइम।"}
          </li>
          <li>
            {en
              ? "Agency check: DoFE's public register of recruitment agencies (1,782 agencies) with DoFE's own status for each. Each check reads DoFE live, and a copy is refreshed every 6 hours. Check dofe.gov.np before paying. The sample contracts name no agency; use the agency search to look up any real one."
              : "एजेन्सी जाँच: वैदेशिक रोजगार विभागको सार्वजनिक दर्ता सूची (१,७८२ एजेन्सी), विभागकै स्थिति सहित। हरेक जाँचमा विभागको साइटबाट प्रत्यक्ष पढिन्छ र प्रति हरेक ६ घण्टामा अद्यावधिक हुन्छ। पैसा तिर्नुअघि dofe.gov.np जाँच्नुहोस्। नमूना सम्झौतामा कुनै एजेन्सीको नाम राखिएको छैन; वास्तविक एजेन्सी एजेन्सी खोजमा हेर्नुहोस्।"}
          </li>
          <li>
            {en
              ? "Permit scam check: seven questions tied to the Act (sections 10, 19, 21, 24, 43) and to DoFE's FEIMS system. It lists warning signs only: it cannot say a permit is genuine, and we found no public DoFE tool that checks a permit by number."
              : "परमिट ठगी जाँच: ऐन (दफा १०, १९, २१, २४, ४३) र विभागको FEIMS प्रणालीमा आधारित सात प्रश्न। यसले चेतावनीका संकेत मात्र देखाउँछ: परमिट असली हो भन्न सक्दैन, र नम्बरले परमिट जाँच्ने कुनै सार्वजनिक विभागीय सेवा हामीले फेला पारेनौं।"}
          </li>
          <li>
            {en
              ? "Promise check: if you type what the recruiter told you, we compare it with the contract and flag a lower wage, a different job, higher fees, longer hours or a different length."
              : "वाचा जाँच: एजेन्टले भनेको कुरा लेख्नुभयो भने हामी सम्झौतासँग दाँज्छौं र कम तलब, फरक काम, बढी शुल्क, बढी घण्टा वा फरक अवधि देखाउँछौं।"}
          </li>
          <li>
            {en
              ? "Languages: English and Malay contracts are read directly. For any other language (Arabic, Nepali, Korean and more) three independent AI readers translate the pages into English, facts are read from each translation, and where they differ the riskier reading is kept and shown. A translated contract is never rated “safe”, and the English translation is shown so a trusted person can check it. Readers sometimes disagree, especially on right-to-left text; when they disagree a lot the app says it could not read the document reliably."
              : "भाषा: अंग्रेजी र मलय सम्झौता सिधै पढिन्छ। अरबी, नेपाली, कोरियाली वा अन्य भाषामा तीन स्वतन्त्र एआई पाठकले पेजलाई अंग्रेजीमा अनुवाद गर्छन्, हरेक अनुवादबाट तथ्य निकालिन्छ, र फरक परेमा बढी जोखिमपूर्ण पढाइ राखी देखाइन्छ। अनुवाद गरिएको सम्झौता कहिल्यै “सुरक्षित” भनिँदैन, र भरपर्दो व्यक्तिले जाँच्न सकून् भनी अंग्रेजी अनुवाद देखाइन्छ। पाठकहरू कहिलेकाहीँ असहमत हुन्छन्, खासगरी दायाँबाट बायाँ लेखिने पाठमा; धेरै असहमत भए एपले भरपर्दो रूपमा पढ्न नसकेको भन्छ।"}
          </li>
        </ul>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
        <h2 className="mb-3 text-xl font-extrabold tracking-tight text-slate-950">{en ? "Sources" : "स्रोतहरू"}</h2>
        <ul className="list-disc space-y-1.5 pl-6 text-sm">
          {Object.values(SOURCES).map((s) => (
            <li key={s.url}>
              <a className="font-medium text-blue-800 underline underline-offset-2 hover:text-blue-950" href={s.url} target="_blank" rel="noreferrer">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
