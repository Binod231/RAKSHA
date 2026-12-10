// Synthetic contract templates in several languages, shared by the evaluation and the model comparison.
// All people, companies and licence numbers are invented. Text for ko and he was written for this test.
export const L = {
  en: {
    dir: "ltr", title: "EMPLOYMENT CONTRACT",
    t: (c) => `Between ${c.employer} (${c.country}) and the Employee, through ${c.agency} (licence ${c.licence}), Kathmandu.
Position: ${c.job}. Duration: ${c.months} months. Wage: ${c.cur} ${c.wage} per month. Hours: ${c.hours} hours per day, ${c.days} days per week.
${c.overtime ? "Overtime is paid at the legal rate." : "Overtime is included in the basic wage and is not paid separately."}
${c.housing ? "The Company provides free accommodation and food." : "Accommodation will be informed on arrival."}
Fees payable by the Employee: ${c.fees.map(([n, a]) => `${n} NPR ${a}`).join("; ") || "none"}.
${c.deduct ? `Deductions: ${c.cur} ${c.deduct} per month for 6 months as agency recovery fee.` : "No deductions from wages."}
Return air ticket: ${c.returnTicket ? "paid by the Company" : "paid by the Employee"}.
Passport: ${c.passport ? "The Company shall hold the Employee's passport for the full contract period." : "The Employee keeps his own passport."}
Termination: ${c.notice ? "30 days written notice by either party, no penalty." : "The Company may terminate at any time without notice; the Employee pays a penalty of three months' wages if he leaves."}
Nepali translation certified by DoFE attached.`,
  },
  ms: {
    dir: "ltr", title: "KONTRAK PEKERJAAN",
    t: (c) => `Antara ${c.employer} (${c.country}) dan Pekerja, melalui ejen ${c.agency} (lesen ${c.licence}), Kathmandu.
Jawatan: ${c.job}. Tempoh: ${c.months} bulan. Gaji: ${c.cur} ${c.wage} sebulan. Waktu kerja: ${c.hours} jam sehari, ${c.days} hari seminggu.
${c.overtime ? "Kerja lebih masa dibayar mengikut kadar undang-undang." : "Kerja lebih masa termasuk dalam gaji pokok dan tidak dibayar berasingan."}
${c.housing ? "Syarikat menyediakan penginapan dan makanan percuma." : "Penginapan akan dimaklumkan semasa ketibaan."}
Yuran yang dibayar oleh Pekerja: ${c.fees.map(([n, a]) => `${n} NPR ${a}`).join("; ") || "tiada"}.
${c.deduct ? `Potongan: ${c.cur} ${c.deduct} sebulan selama 6 bulan sebagai yuran pemulihan ejen.` : "Tiada potongan gaji."}
Tiket penerbangan pulang: ${c.returnTicket ? "dibayar oleh Syarikat" : "dibayar oleh Pekerja"}.
Pasport: ${c.passport ? "Syarikat akan menyimpan pasport Pekerja sepanjang tempoh kontrak." : "Pekerja menyimpan pasportnya sendiri."}
Penamatan: ${c.notice ? "Notis bertulis 30 hari oleh mana-mana pihak, tiada penalti." : "Syarikat boleh menamatkan tanpa notis; Pekerja membayar penalti gaji tiga bulan jika berhenti."}`,
  },
  ar: {
    dir: "rtl", title: "عقد عمل",
    t: (c) => `بين ${c.employer} (${c.country}) والعامل، عن طريق وكالة التوظيف ${c.agency} (ترخيص ${c.licence}) في كاتماندو.
الوظيفة: ${c.job}. المدة: ${c.months} شهراً. الأجر: ${c.wage} ${c.cur} شهرياً. ساعات العمل: ${c.hours} ساعة يومياً، ${c.days} أيام في الأسبوع.
${c.overtime ? "يُدفع أجر العمل الإضافي وفق القانون." : "العمل الإضافي مشمول في الأجر الأساسي ولا يُدفع بشكل منفصل."}
${c.housing ? "توفر الشركة السكن والطعام مجاناً." : "سيتم إبلاغ العامل بالسكن عند الوصول."}
الرسوم التي يدفعها العامل: ${c.fees.map(([n, a]) => `${n} ${a} روبية نيبالية`).join("؛ ") || "لا شيء"}.
${c.deduct ? `الخصومات: ${c.deduct} ${c.cur} شهرياً لمدة 6 أشهر كرسوم استرداد للوكالة.` : "لا توجد خصومات من الأجر."}
تذكرة العودة: ${c.returnTicket ? "على نفقة الشركة" : "على نفقة العامل"}.
جواز السفر: ${c.passport ? "تحتفظ الشركة بجواز سفر العامل طوال مدة العقد." : "يحتفظ العامل بجواز سفره."}
إنهاء العقد: ${c.notice ? "إشعار كتابي قبل 30 يوماً من أي طرف دون غرامة." : "يحق للشركة إنهاء العقد في أي وقت دون إشعار، ويدفع العامل غرامة ثلاثة أشهر من الأجر إذا غادر."}`,
  },
  ne: {
    dir: "ltr", title: "रोजगार सम्झौता",
    t: (c) => `${c.employer} (${c.country}) र कामदारबीच, काठमाडौँस्थित ${c.agency} (इजाजत ${c.licence}) मार्फत।
पद: ${c.job}। अवधि: ${c.months} महिना। तलब: मासिक ${c.cur} ${c.wage}। कामको समय: दिनमा ${c.hours} घण्टा, हप्तामा ${c.days} दिन।
${c.overtime ? "ओभरटाइम कानूनी दरमा भुक्तानी हुनेछ।" : "ओभरटाइम आधारभूत तलबमै समावेश छ, छुट्टै भुक्तानी हुँदैन।"}
${c.housing ? "कम्पनीले निःशुल्क बस्ने ठाउँ र खाना दिनेछ।" : "बस्ने ठाउँ आइपुगेपछि जानकारी गराइनेछ।"}
कामदारले तिर्ने शुल्क: ${c.fees.map(([n, a]) => `${n} रु ${a}`).join("; ") || "केही छैन"}।
${c.deduct ? `तलबबाट कटौती: ६ महिनासम्म मासिक ${c.deduct} ${c.cur}।` : "तलबबाट कुनै कटौती छैन।"}
फर्कने हवाई टिकट: ${c.returnTicket ? "कम्पनीले तिर्ने" : "कामदारले तिर्ने"}।
पासपोर्ट: ${c.passport ? "सम्झौता अवधिभर कम्पनीले कामदारको पासपोर्ट राख्नेछ।" : "कामदारले आफ्नै पासपोर्ट राख्नेछ।"}
सम्झौता अन्त्य: ${c.notice ? "दुवै पक्षले ३० दिनको लिखित सूचना दिनुपर्ने, जरिबाना छैन।" : "कम्पनीले जुनसुकै बेला सूचना बिना अन्त्य गर्न सक्छ; कामदारले छाडेमा ३ महिनाको तलब जरिबाना तिर्नुपर्छ।"}`,
  },
  ko: {
    dir: "ltr", title: "근로계약서",
    t: (c) => `${c.employer}(${c.country})와 근로자 사이의 계약이며, 알선업체 ${c.agency}(허가번호 ${c.licence})를 통해 체결한다.
직무: ${c.job}. 기간: ${c.months}개월. 급여: 월 ${c.cur} ${c.wage}. 근무시간: 하루 ${c.hours}시간, 주 ${c.days}일.
${c.overtime ? "연장근로수당은 법에 따라 지급된다." : "연장근로수당은 기본급에 포함되며 별도로 지급되지 않는다."}
${c.housing ? "회사는 숙소와 식사를 무료로 제공한다." : "숙소는 도착 후 안내한다."}
근로자가 부담하는 비용: ${c.fees.map(([n, a]) => `${n} NPR ${a}`).join("; ") || "없음"}.
${c.deduct ? `급여 공제: 알선 수수료 회수를 위해 6개월간 매월 ${c.deduct} ${c.cur}.` : "급여에서 공제되는 금액은 없다."}
귀국 항공권: ${c.returnTicket ? "회사가 부담한다" : "근로자가 부담한다"}.
여권: ${c.passport ? "회사는 계약 기간 동안 근로자의 여권을 보관한다." : "근로자가 본인의 여권을 소지한다."}
계약 해지: ${c.notice ? "양 당사자는 30일 전 서면 통지로 해지할 수 있으며 위약금은 없다." : "회사는 예고 없이 언제든 해지할 수 있으며, 근로자가 퇴사하면 3개월치 급여를 위약금으로 지불한다."}`,
  },
  he: {
    dir: "rtl", title: "חוזה עבודה",
    t: (c) => `בין ${c.employer} (${c.country}) לבין העובד, באמצעות חברת הגיוס ${c.agency} (רישיון ${c.licence}).
תפקיד: ${c.job}. משך: ${c.months} חודשים. שכר: ${c.cur} ${c.wage} לחודש. שעות עבודה: ${c.hours} שעות ביום, ${c.days} ימים בשבוע.
${c.overtime ? "שעות נוספות משולמות לפי החוק." : "שעות נוספות כלולות בשכר הבסיס ואינן משולמות בנפרד."}
${c.housing ? "החברה מספקת דיור ואוכל ללא תשלום." : "פרטי הדיור יימסרו עם ההגעה."}
תשלומים על העובד: ${c.fees.map(([n, a]) => `${n} NPR ${a}`).join("; ") || "אין"}.
${c.deduct ? `ניכויים: ${c.deduct} ${c.cur} בחודש במשך 6 חודשים עבור דמי גיוס.` : "אין ניכויים מהשכר."}
כרטיס טיסה חזרה: ${c.returnTicket ? "על חשבון החברה" : "על חשבון העובד"}.
דרכון: ${c.passport ? "החברה תחזיק בדרכון העובד לאורך תקופת החוזה." : "העובד שומר על הדרכון שלו."}
סיום: ${c.notice ? "כל צד רשאי לסיים בהודעה בכתב של 30 יום ללא קנס." : "החברה רשאית לסיים בכל עת ללא הודעה מראש; העובד ישלם קנס של שכר שלושה חודשים אם יעזוב."}`,
  },
};

export const GOOD = { employer: "Synthetic Employer Co.", country: "Malaysia", job: "Factory operator", months: 24, cur: "MYR", wage: 1500, hours: 8, days: 6, overtime: true, housing: true, fees: [["Service charge", 10000]], deduct: 0, returnTicket: true, passport: false, notice: true };
export const BAD = { ...GOOD, hours: 12, days: 7, overtime: false, housing: false, fees: [["Service charge", 85000], ["Visa", 40000]], deduct: 300, returnTicket: false, passport: true, notice: false };

export const page = (lang, c) =>
  `<html dir="${L[lang].dir}"><head><meta charset="utf-8"><style>body{font-family:"Noto Sans","Noto Sans Arabic","Noto Sans Devanagari","Noto Sans CJK KR","Noto Sans Hebrew",sans-serif;font-size:16px;line-height:1.7;margin:40px 56px;white-space:pre-line}h1{text-align:center}.b{border:2px solid #b00;color:#b00;text-align:center;padding:4px;font-weight:bold;margin-bottom:12px}</style></head><body><div class="b">SYNTHETIC TEST DOCUMENT. Invented people. Not a real contract.</div><h1>${L[lang].title}</h1>${L[lang].t(c)}</body></html>`;
