/**
 * Every rule cites one of these. Checked on 2026-12-03 against the documents themselves
 * (the Act text), DoFE's own pages, or the named publisher. Figures can change: tell users to confirm with DoFE.
 */
export const SOURCES = {
  act: {
    label: "Foreign Employment Act, 2064 (2007), ILO NATLEX copy",
    url: "https://www.ilo.org/sites/default/files/wcmsp5/groups/public/@asia/@ro-bangkok/@sro-new_delhi/documents/genericdocument/wcms_300684.pdf",
  },
  freeVisa: {
    label: "ILO case study: free-visa free-ticket, NPR 10,000 service charge from 6 July 2015",
    url: "https://www.ilo.org/media/284141/download",
  },
  freeVisaPost: {
    label: "The Kathmandu Post: free-visa free-ticket policy, seven countries",
    url: "https://kathmandupost.com/money/2023/05/11/task-force-studying-effectiveness-of-free-visa-free-ticket-policy",
  },
  epsKorea: {
    label: "EPS Nepal (DoFE): Korea's government-to-government Employment Permit System",
    url: "https://epsnepal.gov.np/page/about-us",
  },
  japanSsw: {
    label: "Japan Ministry of Foreign Affairs: Japan-Nepal cooperation memorandum on specified skilled workers (2019)",
    url: "https://www.mofa.go.jp/press/release/press4e_002398.html",
  },
  forcedLabour: {
    label: "ILO indicators of forced labour (retention of identity documents)",
    url: "https://www.ilo.org/sites/default/files/2025-11/ILO%20Indicators%20of%20Forced%20Labour%202025.pdf",
  },
  hours: {
    label: "ILO Hours of Work (Industry) Convention, 1919 (C001)",
    url: "https://normlex.ilo.org/dyn/nrmlx_en/f?p=NORMLEXPUB:12100:0::NO::P12100_ILO_CODE:C001",
  },
  amnesty: {
    label: "Amnesty International, Dec 2017: almost two-thirds of surveyed Nepali workers paid excessive or illegal fees",
    url: "https://www.amnesty.org/en/latest/news/2017/12/nepal-migrant-workers-failed-by-government-exploited-by-businesses-2/",
  },
  dofeContact: {
    label: "DoFE contact page (toll free 1140, 01-4792671, info@dofe.gov.np)",
    url: "https://dofe.gov.np/contact-us/",
  },
  dofeComplaints: {
    label: "DoFE online complaint and case system",
    url: "https://ujuri.dofe.gov.np",
  },
  dofeRegister: {
    label: "DoFE register of recruitment agencies (snapshot 3 Dec 2026)",
    url: "https://foreignjob.dofe.gov.np/Home/RecruitmentAgency",
  },
  dofeFeims: {
    label: "DoFE Foreign Employment Information Management System (FEIMS), worker login",
    url: "https://feims.dofe.gov.np",
  },
  dofeFerms: {
    label: "DoFE FERMS page (hotline 1141, call centre 16600150005)",
    url: "https://ferms.dofe.gov.np",
  },
  feimsGuide: {
    label: "Online Khabar: how a worker registers on FEIMS with their own passport number",
    url: "https://english.onlinekhabar.com/thinking-of-leaving-nepal-for-foreign-job-heres-what-you-need-to-do-to-apply-for-permit.html",
  },
  dofeProviders: {
    label: "DoFE lists of approved medical, orientation and insurance providers (snapshot 3 Dec 2026)",
    url: "https://foreignjob.dofe.gov.np/Home/MedicalAgency",
  },
  dofe: { label: "Department of Foreign Employment", url: "https://dofe.gov.np" },
} as const;

/** The fee cap that the free-visa free-ticket policy sets for the service charge, in NPR. */
export const SERVICE_CHARGE_CAP_NPR = 10_000;
