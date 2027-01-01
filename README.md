# Raksha (रक्षा): A contract guardian for Nepali migrant workers

> Photograph a foreign-employment contract. Raksha explains it in plain Nepali, flags red flags against Nepal's foreign-employment rules (each with a source), checks the recruiting agency against the Department of Foreign Employment's own register, and drafts a complaint letter.

**Live app: https://raksha.amplify.app** (production) · preview: https://preview-v4l6--raksha.amplify.app

**Decision support, not legal advice.** Raksha reads a contract and points out terms that conflict with Nepal's published rules. It cannot say a contract or a labour permit is genuine: only the Department of Foreign Employment (DoFE) can confirm that. The demo uses synthetic contracts only, and they name no agency, because a real agency's name is never put in a made-up contract.

## For judges: try it in 60 seconds

No account is needed for any of these steps.

1. **See a bad contract checked:** [raksha.amplify.app/demo/bad](https://raksha.amplify.app/demo/bad). The verdict is "Do not sign": NPR 125,000 asked, at least NPR 115,000 of it not allowed by Nepal's policy, and every red flag shows its legal source. Tap **Listen** to hear the result read aloud (on phones with a Nepali or Hindi voice).
2. **Explore where workers go:** on the [home page](https://raksha.amplify.app) map, hover over or tap Jhapa (34,362 labour approvals in 2080/81). Flight lines show the real destinations from Koshi Province.
3. **Before you sign:** tap UAE on the map to see the rules that apply there, and the Nepal embassy's contacts in that country.
4. **Learn before you go:** [/learn](https://raksha.amplify.app/learn) has six one-minute lessons, read aloud, and a short quiz.
5. **Spot a fake permit:** [/verify](https://raksha.amplify.app/verify) asks seven questions, each tied to the law or to DoFE's own system.
6. **Check a real upload:** at [/analyze](https://raksha.amplify.app/analyze), upload a contract or one of the sample PDFs linked on the home page. Without an account you get 2 checks a day and the result is not saved; a free account allows 10 a day, keeps results and adds a share link for family.

**How to verify our claims**

- The AI only reads the contract. Fixed rules in code decide every red flag, each with a source: [`lib/rules.ts`](lib/rules.ts).
- Agency and migration figures come from DoFE and the Ministry of Labour. Every table must add up to its report's own total before it is stored ([`lib/migration-sync.ts`](lib/migration-sync.ts)).
- 149 unit tests run on every push: [![CI](https://github.com/Binod231/RAKSHA/actions/workflows/ci.yml/badge.svg)](https://github.com/Binod231/RAKSHA/actions/workflows/ci.yml)
- Demo video: [ADD YOUTUBE LINK]

**Any destination country.** Raksha checks a contract for any country, not only the Gulf and Malaysia. The checks on passport, wages, hours, overtime, salary deductions, housing, tickets, termination, the agency and the missing Nepali translation do not depend on the country. Nepal's free-visa free-ticket policy and its NPR 10,000 service-charge cap cover seven countries (Malaysia, Qatar, Saudi Arabia, UAE, Kuwait, Bahrain, Oman), so for any other country Raksha names the country, says the policy does not list it, and tells the worker to confirm the fee limit with DoFE instead of claiming a cap. South Korea and Japan have their own official routes, so Raksha adds a sourced check for each. Jobs for Korea are normally arranged through the government's EPS system ([EPS Nepal](https://epsnepal.gov.np/page/about-us)), so a fee paid to a private agent gets a "confirm with EPS Nepal" flag. For Japan it suggests confirming the agency and demand letter, citing the [Japan-Nepal cooperation memorandum on specified skilled workers](https://www.mofa.go.jp/press/release/press4e_002398.html). Both are worded as checks to make, never as a finding that a contract is illegal. Try sample 4 (Japan) and sample 5 (Korea, through a private agent) on the home page. For every country, the result's "If you need help" box names the Nepali mission that serves it, taken from the Ministry of Foreign Affairs' own lists: the embassy if Nepal has one there, or the embassy that also serves the country (Poland and Romania from Berlin, Malta from Madrid, Iraq from Kuwait, Cyprus from Tel Aviv, and so on), with the mission's official website. That covers 94 of the 103 distinct countries in DoFE's latest report; for the rest (a few territories) it links the Ministry's list. Phone numbers and emails are shown for the missions whose contact page we copied exactly (`lib/embassies.ts`, `lib/missions.ts`); a number printed without its country code is left out instead of guessed. Any country the contract names is shown by name, with a Nepali spelling for all 106 countries in DoFE's latest report and a few more; a country Raksha has never seen is still shown as the model read it. The home-page map draws the largest destinations from DoFE's reports.

## The problem

Workers leaving Nepal for Malaysia and the Gulf often sign contracts in a language they cannot read. Amnesty International's 2017 survey found that [almost two-thirds of Nepali workers surveyed in Nepal and Malaysia paid excessive or illegal recruitment fees](https://www.amnesty.org/en/latest/news/2017/12/nepal-migrant-workers-failed-by-government-exploited-by-businesses-2/). Since July 2015 Nepal's free-visa free-ticket policy has required employers in seven countries to pay for the visa and air ticket, and caps the agency service charge at NPR 10,000. Many workers do not know this when an agent asks for NPR 100,000. Fake permits and unlicensed agents add to the risk.

## Who it helps, and why this is social good

**The community.** Nepali workers heading to the Gulf and Malaysia, many of whom cannot read the contract they are asked to sign. Their remittances are roughly [a quarter of Nepal's GDP](https://www.ilo.org/sites/default/files/2025-10/PPR%20MW%20factsheet.pdf) (ILO), so the cost of their being cheated falls on whole households, not only on them.

**The harm, from outside sources.**
- Almost two-thirds of the Nepali workers Amnesty surveyed in Nepal and Malaysia [paid excessive or illegal recruitment fees](https://www.amnesty.org/en/latest/news/2017/12/nepal-migrant-workers-failed-by-government-exploited-by-businesses-2/).
- The ILO says many workers [take on substantial debt before they get a job abroad, which raises their vulnerability to exploitation](https://www.ilo.org/resource/news/nepali-migrant-workers-still-face-heavy-costs-jobs-abroad).
- There is a peer-reviewed [systematic review of the health and well-being of Nepali migrant workers in the Gulf and Malaysia](https://pmc.ncbi.nlm.nih.gov/articles/PMC7592279/) (Paudyal et al., 2020), and a [study of the need for pre-departure mental-health training](https://pmc.ncbi.nlm.nih.gov/articles/PMC7441079/) that reports around 1,000 Nepali migrant workers die abroad each year.

**What Raksha changes.** It is pre-departure education that fits on a phone, which the competition's "education" and "health" themes both point at. Nepal's Foreign Employment Act already requires workers to take pre-departure training (section 27); Raksha adds the part no classroom can: it reads the worker's *own* contract, in Nepali, and says which terms break Nepal's rules, with a source for each, before any money changes hands. Debt taken on for illegal fees is the pressure the sources above link to exploitation and poor well-being, so catching an illegal fee before it is paid is where the app acts.

**How impact is measured.** Every result states what it found: the number of red flags, the NPR amount the worker is asked to pay, and how much of it Nepal's policy does not allow (for the synthetic sample contract: NPR 125,000 asked, NPR 115,000 not allowed). The `/impact` page shows aggregate counts only. **What is not measured yet:** outcomes for real workers. The sample figures come from invented contracts, and the app has not been tested with workers. We say so rather than imply otherwise.

## What it does

**Check a contract**

1. The worker photographs or uploads a contract (PDF, PNG, JPEG, WebP, up to 5 MB).
2. **Amazon Bedrock** extracts facts: wage, hours, housing, deductions, fees, duration, termination, passport handling, destination, agency. A cheap language check (Nova Lite) decides the route:
   - **English or Malay:** Nova Pro reads the file directly (Converse API, forced tool use).
   - **Any other language (Arabic, Nepali, Korean, Hebrew and more):** three independent readers (Kimi K2.5, Gemma 3 27B, Qwen3-VL) translate the pages into English in parallel; Nova Pro extracts facts from each translation; the readings are merged. Where they differ, the riskier reading is kept (any reader seeing a kept passport is enough; fees need two of three), a plain-text check also looks for "company keeps the passport" in the English, and every disagreement is listed in the result. The English translation is shown to the user. A translated contract is never rated "safe". The Nepali and English explanation for these contracts is built from fixed templates over the extracted facts, so it never depends on a model's Nepali.
   - A PDF in another language is rendered to page images in the browser (pdf.js) and sent as images, because those readers do not take PDFs.
3. The terms are explained in Nepali with an English fallback (one-tap toggle, Nepali digits in Nepali mode).
4. A **rules engine written in TypeScript** decides the red flags. The model never decides what is illegal; it only extracts. Every flag cites a source.
5. Verdict: **Safe / Risky / Do not sign**, questions to ask before signing, and a drafted complaint letter addressed to DoFE with the offices to contact (DoFE's own phone numbers and its online complaint portal).
6. **The money card** shows what the worker is asked to pay in NPR, how much of it the free-visa free-ticket policy does not allow, and the take-home pay after salary deductions. Arithmetic on written terms only.
7. **"What did the agent tell you?"** (optional). The worker types the promised job, wage, fee, hours and length. Raksha compares them with the contract and shows every mismatch in a table.
8. The agency named in the contract is checked against **DoFE's public register of 1,782 recruitment agencies**, by licence number first and then by name, with DoFE's own status (Active, Blocked, Suspended, Inactive, renewal expired).
9. If the photo is a **work permit or visa** instead of a contract, Raksha says so and sends the worker to the permit check: a permit has no terms to analyse, and only DoFE can say whether it is genuine.
10. Anyone can check a contract without an account (2 a day per network, 200 a day for all guests together, so the AI cost stays bounded); the result is shown and not saved. The network is read from CloudFront's viewer address, which a client cannot forge, and only a daily one-way hash of it is kept, for two days. Signed-in users get 10 a day, keep a history and can create a read-only **share link** for family.
11. **Made for people who cannot read well, or cannot see.** See the next section.

**For workers who read slowly, or not at all, and for blind users**
| Feature | What it does |
|---|---|
| **Listen** | A large button on the verdict reads the verdict, the money and the three main problems aloud. A button on each red flag reads why it matters and what to do. It uses the phone's own speech voice, so nothing is sent to a server. It prefers a Nepali voice and falls back to a Hindi voice (same script), saying so on screen. With neither, it shows one clear message instead of silent buttons. |
| **One-glance verdict** | A large panel with one icon shape per outcome (check, triangle, cross), the headline, and one line with the red-flag count and the money. Colour is never the only signal. |
| **Screen readers** | Focus moves to the verdict when a result appears, progress and file selection are announced, and question groups are labelled. |
| **Voice permit check** | On `/verify` each question can be read aloud and answered with a large Yes, No or Not sure button. "Not sure" is never counted as safe: it gives a "be careful" result and lists what to find out. |
| **Photo check** | After a photo is chosen, the browser looks at it on the device and warns if it is dark, small or may be blurry, while it is easy to retake. It only warns and never blocks. The blur limit was set from real sample pages at different blur levels. It cannot tell whether a page is cut off. |
| **Text size and Simple view** | Three text sizes and a Simple view switch, remembered on the device. Simple view keeps the verdict, the money and what to do, and hides the legal explanation, quoted clause, sources, key-terms table and translation. It changes layout only, not wording. |
| **Send to family** | One tap sends the verdict and the money to WhatsApp, or through the phone's share menu. The message has no names and no contract text. |

Not done: live camera guidance, audio sharing (it would need a paid server-side voice), and other Nepali languages. Voice quality depends on the phone; we tested the buttons with a simulated speech engine and have not yet heard them on real phones or with a real screen reader.

**Help abroad.** For nine destinations (the seven free-visa countries, Japan and South Korea), the map's "Before you sign" panel and the result page show Nepal's embassy contacts there, copied exactly from each embassy's own contact page and linked to it (`lib/embassies.ts`). For other countries the app links to the Ministry of Foreign Affairs' list of missions instead of guessing.

**Other pages**

| Page | What it does |
|---|---|
| `/verify` | "Is my permit a scam?": seven questions (Yes, No or Not sure, each readable aloud) find warning signs of fake permits and job scams, each tied to the Foreign Employment Act or to DoFE's FEIMS system. It never says a permit is genuine. It explains how to confirm with DoFE: phone lines, your own FEIMS login, the agency search, the complaint portal. We found no public DoFE tool that checks a permit by its number, and say so. |
| `/learn` | "Know before you go": six one-minute lessons in Nepali and English (fee limit, receipts, the contract, the passport, the agency licence, where to complain), each read aloud and sourced, then a six-question quiz. Pre-departure education that fits on a phone. |
| `/agencies` | Search DoFE's recruitment agencies (1,782), approved medical centres (223), orientation training centres (140) and insurers (20), plus the feed of recent status changes. |
| `/demo/bad`, `/demo/risky`, `/demo/good` | Three synthetic contracts, no sign-in needed. The agency section is a live search of the real register. |
| `/impact` | Aggregate counts only: contracts checked, red flags found, most common flags. No files, names or contract text. |
| `/rules` | Every rule with its source. |

**Where workers come from, and where they go (home page).** An interactive map of Nepal's 77 districts and 7 provinces, shaded by labour approvals. Hover or tap a district: it lifts out of the map with its name and number. Province view zooms into a province's districts. Flight lines run to the top destination countries, with planes on the biggest routes. Arrow keys move through places by rank; the table under the map has every number. All figures are official:

| Data | Source | Detail |
|---|---|---|
| Approvals by district, 2080/81 | Ministry of Labour, *Nepal Labour Migration Report 2024*, Annex 5 (FEIMS) | first-time and all approvals, men and women |
| Destinations by province, 2080/81 | Same report, Table 3.2 | each province's top 10 countries plus "others", first-time approvals |
| Approvals by district and destination, each month | DoFE monthly progress reports (district-wise and country-wise tables) | destinations for all of Nepal only |

Tap a destination and a short "Before you sign" panel lists only rules the contract check already applies, each with its source: for the seven free-visa free-ticket countries, the employer pays the visa and ticket and the service charge is at most NPR 10,000; for any other country, confirm the legal fee with DoFE; everywhere, keep your passport and check the agency's licence. Every table is accepted only if its rows add up to the report's own total. Destinations are never published by district, so the map shows a province's destinations for a year and national destinations for a month, and says which. Counts are labour approvals, not people, and leave out work in India, which needs no approval. A daily job (`.github/workflows/sync-migration.yml`) looks for new DoFE monthly progress reports (it added Kartik 2083 on its first run), reads both tables with `scripts/migration/fetch-dofe.py`, and sends them to `/api/sync?part=migration`, which checks them again before storing. The annual province table is read by hand with `scripts/migration/parse-annual-provinces.py` when a new report comes out. District-level destinations would need DoFE to release a district-by-country table (for example under the Right to Information Act).

**Kept current with DoFE.** Each agency check asks DoFE's own site first (4 s timeout), so the status is read at that moment. If DoFE is slow or down, the app falls back to its last copy and says so on screen. Anything that changed is written back. A scheduled GitHub Actions job (every 6 hours, `.github/workflows/sync-dofe.yml`) calls the secret-protected `/api/sync` endpoint, refreshes the whole register and the provider lists, and records every new record and every status change in `agency_changes`. Amplify Gen 3 has no built-in scheduler, so the schedule lives outside the backend, as the Amplify guidance recommends.

## Architecture and Amplify mapping

```
Browser (Next.js 16, React 19, Tailwind 4)
  │  sign-up / sign-in (email + password)          ──► Amplify Gen 3 Auth
  │  history, share token, delete (RLS-protected)  ──► Amplify Gen 3 Data API (managed Postgres)
  ├─ POST /api/analyze (file in memory only)
  │     │ createServerAuth: is the user signed in?  ──► Amplify Auth session cookie
  │     │ rate limit: 10 / user / day, or 2 / guest  ──► `analyses`, `guest_checks` (hashed)
  │     │ Bedrock Converse (document / image input) ──► Amplify Bedrock integration (pinned model)
  │     │ agency status, live from DoFE             ──► foreignjob.dofe.gov.np, falls back to `agencies`
  │     │ rules engine + complaint                  ──► deterministic TypeScript, cited sources
  │     └ save result (service_role, server only)   ──► Amplify Data API
  └─ /api/agency, /api/provider: search live, fall back to our copy
GitHub Actions (every 6 h) ──► POST /api/sync (secret header) ──► upsert register, log changes
Hosting + SSR + routes: Amplify Gen 3 (adapter-nextjs), preview and production environments
```

| Amplify Gen 3 feature | Use in Raksha |
|---|---|
| Hosting for Next.js (SSR + route handlers) | Whole app, `aws amplifygen3 deploy` |
| Managed Postgres + migrations | Ten migrations in `migrations/`: `analyses`, `agencies`, the DoFE register, `promise`, DoFE providers, change tracking, migration statistics (districts, countries, province destinations), and `guest_checks` |
| Row level security | Owners read and delete only their rows; browsers cannot insert into `analyses` and may update only `share_token`; the DoFE reference tables are public read-only; only the server writes them |
| Auth (email + password) | Optional: guests get 2 checks a day that are not saved; signed-in users get 10 a day, saved history and share links |
| Bedrock integrations | Four `integration connect bedrock` integrations, each pinned to one model (Nova Pro, Nova Lite, and the three readers), with prefixes so their variables do not clash; the server role can call only those models |
| Secrets | `SYNC_SECRET` set with `aws amplifygen3 var set --secret`; never in code |
| Access and firewall logs | `logs-config edit`: access 20%, firewall 100%, to CloudWatch, both environments |
| Managed firewall + headers | Amplify's default WAF, plus HSTS, CSP (allowing only the Amplify backend), X-Frame-Options and nosniff in `next.config.ts` |
| Environments | `preview` for testing, `production` for release |
| Local stack | `aws amplifygen3 local run` for development |

### Agent Toolkit for AWS: Amplify skill

The `aws-amplify` skill from the Agent Toolkit for AWS is installed for Kiro (and Cursor and the universal agents). The screenshot is `aws agent-toolkit list-installed-skills` plus the skill's folder and header; the skill files are dated 3 Dec 2026, when I installed it with `aws agent-toolkit add-skill --skill-name aws-amplify`. Its rules shaped the migrations (grants and row level security in the same file), the server-only secrets, the Bedrock model check before building, and the preview-then-production deploys.

![Terminal showing the aws-amplify skill installed for Kiro through the Agent Toolkit for AWS](public/proof/agent-toolkit-skill.png)

### Brand and design

The design tells the story of the app in pictures, for people who read slowly or not at all. The site is warm cream paper with navy ink, like a printed public notice. The home-page hero is an illustrated band (`public/brand/background.jpeg`): the Himal, Dharahara, Swayambhu with prayer flags and Newari temples on the left, a worker in a dhaka topi checking a contract on a phone in the middle, and a plane leaving for Gulf towers on the right. The text and the district map sit in its empty sky, so nothing covers the art. The footer of every page uses a matching illustration (`public/brand/footer.jpeg`) with the links in its open ground. Below 1024 px the footer links stack above the art instead of sitting on it. The header is a cream bar with a thin navy and crimson rule and a faint Himal line behind the tabs (`components/header.tsx`). While a page loads after a link click, a plane flies across the top of the screen (`components/route-progress.tsx`), and the same plane on a dotted route is the loading view everywhere: page changes, sign-in checks, saved results, the map and the agency searches (`app/loading.tsx`, `components/plane-loader.tsx`). Both respect reduced-motion settings.

The logo is a shield (protection) with the Himal, a pagoda, a stupa and Dharahara (Nepal), and a contract page with a check in front ("your contract was checked"), under the crimson cap of the first logo (`components/logo.tsx`, `public/brand/raksha-mark.svg`). The browser-tab icon is a simpler version, because the temples cannot be read below 40 px (`app/icon.svg`, `app/favicon.ico`). The home-screen icons (`app/apple-icon.png`, `public/brand/`), the web app manifest (`app/manifest.ts`) and the link-preview image with the full scene (`app/opengraph-image.png`) use the same artwork.

Colours are defined once in `app/globals.css`: a cream page, ivory cards (Tailwind `white` is redefined as ivory), the cool `slate` greys redefined as warm sand and brown, and the `blue` scale as the brand navy. So every page follows the paper look without restyling each one. Red, amber and green are kept for verdicts and status only. The logo and icons keep their own fixed colours. Shared pieces (`card`, `btn-primary`, `section-title`) are Tailwind utilities defined there. There are no emoji in the interface: icons are inline SVG (`components/icons.tsx`). The layout works from 320 px phones to wide screens: below 1024 px the main navigation opens from a hamburger button in the header, text is 10% smaller below 480 px (`--device-scale` in `app/globals.css`, combined with the A / A / A choice), the hero puts the text above the map below 1280 px, and nothing on the map can widen the page.

### Tolerant reading of the model's answer

The model is told to return a strict structure, but real contracts make it drift: a country that is not on our list, "1,200 MYR" instead of 1200, a skipped field. An earlier version rejected the whole answer in that case and told the user "we could not read this document" about a readable PDF. Now `lib/lenient.ts` repairs what is unambiguous (numbers written as text, wording differences, a country such as Dubai mapped to UAE or Japan to "Other"). Anything it cannot understand becomes "unclear", never "no", so a repaired field can raise a warning but cannot hide one. The log records which fields needed repair (names only, never values). Two further guards in `lib/normalise.ts`: a one-time fee the worker pays to the agency is never treated as a salary deduction, and a contract length is kept only if the model quotes the sentence it came from (a probation period is not a contract length).

### Why the analyze response is streamed

The CDN in front of an Amplify app answers 504 if no byte arrives within about 25 seconds, even though the function limit is 60. A contract in another language takes 20 to 40 seconds, so `/api/analyze` sends a first byte at once and a heartbeat every 8 seconds, then the JSON result. We measured this on the deployed preview: a 45-second response with heartbeats arrived intact, while the same wait without heartbeats was cut off after about 28 seconds. Because the status line is sent first, errors from this point on are returned as `{"error": {...}}` with HTTP 200.

### Privacy and safety choices

- **The raw file is never stored.** It lives in the request's memory, goes to Bedrock, and is discarded. Only extracted terms and results are saved. For a contract read through translation, the English translation is also saved with the owner's result so they can check it; it is never included in a family share link.
- Share links use a 128-bit random token; sharing can be turned off at any time. The share API never returns the owner id.
- Rules, not the LLM, decide flags. The prompt tells the model to treat document text as data and ignore instructions inside it.
- Server-only secrets and credentials; the browser gets only the publishable key.
- Uploads are checked by their real bytes (not the browser MIME type) and capped at 5 MB. Search inputs reduce to `[a-z0-9]` tokens before they reach a query.
- The sync endpoint answers 403 without the right secret and refuses to run if the secret is missing or short. It also refuses to apply a truncated answer from DoFE.
- The DoFE copies keep only business facts: name, permission number, district, address, status. No phone numbers, e-mails or proprietor data.

## The rules (all cited in the app at `/rules`)

| Rule | Source |
|---|---|
| Employer pays visa and air ticket for Malaysia, Qatar, Saudi Arabia, UAE, Kuwait, Bahrain, Oman | Free-visa free-ticket policy, July 2015 ([ILO case study](https://www.ilo.org/media/284141/download), [Kathmandu Post](https://kathmandupost.com/money/2023/05/11/task-force-studying-effectiveness-of-free-visa-free-ticket-policy)) |
| Agency service charge at most NPR 10,000 | same |
| Fees only as in the contract, with a receipt; charging above the limit is punishable (s. 24, 53) | [Foreign Employment Act 2064 (2007)](https://www.ilo.org/sites/default/files/wcmsp5/groups/public/@asia/@ro-bangkok/@sro-new_delhi/documents/genericdocument/wcms_300684.pdf) |
| Contract must be made clear to the worker, translated into Nepali and certified by DoFE (s. 25) | Act |
| Only licensed institutions may recruit (s. 10, 11); penalties for unlicensed recruiting (s. 43) | Act |
| Labour permission sticker put on the passport by DoFE only after training, health and insurance certificates, both contracts and the payment receipt (s. 19); personal-basis route (s. 21) | Act |
| Complaints to DoFE (s. 35, 36), one-year limit (s. 60), Tribunal (s. 64) | Act |
| Agency status (Active, Blocked, Suspended, Inactive, renewal expired) | [DoFE register of recruitment agencies](https://foreignjob.dofe.gov.np/Home/RecruitmentAgency) |
| Approved medical, orientation and insurance providers | [DoFE public lists](https://foreignjob.dofe.gov.np/Home/MedicalAgency) |
| Complaint offices and numbers | [DoFE contact page](https://dofe.gov.np/contact-us/) (toll free 1140, 01-4792671), [FERMS page](https://ferms.dofe.gov.np) (hotline 1141, call centre 16600150005), [online complaint system](https://ujuri.dofe.gov.np) |
| Retention of passport, penalties for leaving, excessive overtime | [ILO indicators of forced labour](https://www.ilo.org/sites/default/files/2025-11/ILO%20Indicators%20of%20Forced%20Labour%202025.pdf) |

Section numbers were read from the Act's text. DoFE's own pages list different phone numbers in different places, so the app shows all of them with their sources and tells users to confirm on dofe.gov.np. Fee limits can change too.

## Run it

```bash
export PATH=$HOME/.local/bin:$PATH      # AWS CLI >= 2.43 with `amplifygen3`
npm install
aws amplifygen3 local run               # needs Docker; starts backend + dev server
```

Deploy:

```bash
aws amplifygen3 integration connect bedrock --name raksha_ai --app raksha --env preview --arn <inference-profile-arn>
printf %s "$(openssl rand -hex 32)" | aws amplifygen3 var set SYNC_SECRET --secret -e preview -e production
aws amplifygen3 deploy                  # preview
aws amplifygen3 deploy -e production    # after review
```

Use the same `SYNC_SECRET` value as a GitHub repository secret named `SYNC_SECRET` so the scheduled workflow can call `/api/sync`. Optional: `ANALYSES_PER_DAY` overrides the per-user daily limit (default 10).

Bedrock models: `us.amazon.nova-pro-v1:0` (extraction; set by the integration as `BEDROCK_MODEL_ID`), `us.amazon.nova-lite-v1:0` (language check), and `moonshotai.kimi-k2.5`, `google.gemma-3-27b-it`, `qwen.qwen3-vl-235b-a22b` (readers for other languages). Add the readers' integrations with `aws amplifygen3 integration connect bedrock --name reader_kimi --arn arn:aws:bedrock:us-east-1::foundation-model/moonshotai.kimi-k2.5 --prefix READ_KIMI --env preview --env production`, and likewise for the others. Claude models are not used: they need Anthropic's one-time use-case form and are sold through AWS Marketplace, which promotional credits may not cover. Whether credits cover the three reader models should be confirmed in Cost Explorer.

Quality checks (run on every push by `.github/workflows/ci.yml`):

```bash
npm run typecheck   # next typegen + tsc
npm run lint
npm test            # 149 unit tests, no AWS credentials needed
npm run build
```

The tests cover the rules engine (including the NPR 10,000 cap at exactly 10,000 and 10,001), the money card, agency matching, input validation, the parsing and repair of the model's answer, the merge of the three readers, the permit scam questions (including "Not sure"), the speech text and voice choice, the photo check, and the migration data (all 77 districts, totals that must add up, DoFE's spellings of districts and countries, the real Asoj 2083 tables as a fixture). A separate workflow (`uptime.yml`) checks the live site every 30 minutes and does not call the AI. Lighthouse (mobile, production home page, 10 Dec 2026, before the illustrated hero and footer images were added, so re-run it before quoting these): performance 95, accessibility 100, best practices 100, SEO 100. The sample result page `/demo/bad` scored performance 89 on preview, accessibility 100, best practices 100.

Scripts:

| Script | Use |
|---|---|
| `scripts/check-rls.mjs` | Signs up two throwaway users and verifies row level security. Run on local or preview only. |
| `scripts/eval/run.mjs` | Evaluation on 12 synthetic documents (below). |
| `scripts/import-agencies.mjs`, `scripts/import-providers.mjs` | Regenerate a migration from DoFE's public lists. |
| `scripts/migration/fetch-dofe.py` | Finds new DoFE monthly reports and reads their district and country tables (`--parse report.pdf` to inspect one). |
| `scripts/migration/parse-annual-provinces.py` | Reads Table 3.2 (destinations by province) from the ministry's annual report. |
| `scripts/migration/build-map.py` | Rebuilds the district and province outlines (`lib/nepal-map.ts`) and names (`lib/districts.ts`) from open data. |
| `scripts/samples/*.html` | Sources of the PDFs in `public/samples/`. |

## Cost

Nova Pro on Bedrock in us-east-1 costs [$0.80 per million input tokens and $3.20 per million output tokens](https://aws.amazon.com/nova/pricing/). Estimate, not yet measured from billing: a one-page contract is roughly 4,000 input tokens and 1,500 to 2,000 output tokens, so about **$0.01 per analysis**. Each analysis takes 11 to 16 seconds. The cap of 10 analyses per user per day limits worst-case Bedrock spend to about $0.10 per user per day; guests are capped at 2 a day per network and 200 a day in total, about $2 a day at most. A contract in another language costs more (three readers plus three extractions): estimate a few cents. Amplify Gen 3 hosting and backend run on the free Basic plan. Cost Explorer for 3 Dec 2026 showed all Bedrock usage that day, about $0.55 across roughly a hundred test analyses, fully offset by credits; that included only Nova models, so check the reader models' line before relying on credits for them.

## Evaluation

`scripts/eval/run.mjs` generates 18 synthetic documents and sends them through the real pipeline (Bedrock, rules engine, register lookup): English, Malay, and Arabic, Nepali, Korean and Hebrew contracts (a good and a bad version of each), a photographed contract, a typed-promise case, a blocked agency, a work-permit image, and a recipe. The active and blocked agencies are read from the DoFE register at run time. Result on 8 Dec 2026: **17 of 18 as expected** (earlier runs: 14 of 17, then 15 of 18) (the previous run, before the work-permit case was added, was 14 of 17). Results vary a little between runs because the models are not fully deterministic.

| Case | Expected | Result |
|---|---|---|
| English: good, bad, risky, blocked agency, with typed promise, photographed | safe / do not sign / risky / do not sign / do not sign / do not sign | all as expected |
| Malay: bad | do not sign | as expected |
| Malay: good | safe | safe in most runs; in the last run **risky**, because one reader called the housing clause unclear. It errs on the safe side. |
| Arabic: good, bad | risky (translated) / do not sign with passport flagged | as expected |
| Korean: good, bad | risky (translated) / do not sign with passport flagged | as expected |
| Nepali: good, bad | risky (translated) / do not sign with passport flagged | as expected in the last run (one earlier run missed the over-cap fee) |
| Hebrew: good | risky (translated) | risky in the latest run (an earlier run gave a false "do not sign" because the readers disagreed on 7 fields) |
| Hebrew: bad | do not sign, passport flagged | **do not sign, but the passport clause was missed** (unchanged since the first run); the readers disagreed on 10 fields and the app said so |
| A work-permit image | not analysed as a contract; sent to the permit check | as expected |
| A recipe | rejected as not a contract | as expected |

Translated contracts take 17 to 35 seconds. This is a small test set built by us, with machine-written documents in Korean and Hebrew: it shows the pipeline works on its own cases, not how accurate it is on real contracts. Run it: `EVAL_PASSWORD=... APP_URL=... node scripts/eval/run.mjs` against a running local stack.

## Limits

- English and Malay are read directly and reliably in our tests. Other languages are read through machine translation by three models: it works on our Arabic, Korean and Nepali tests but is less reliable than direct reading, and weak on Hebrew. Such contracts are never rated "safe", the translation is shown, and heavy disagreement between readers is reported. Real scanned or photographed contracts in other scripts are untested and are likely to be harder than our clean synthetic pages. The translated route uses 3 readers, so it costs more and takes 17 to 35 seconds.
- Extraction by a language model can be wrong. Every result shows quoted text and the app tells users to verify.
- Listening depends on the voices installed on the phone. A phone with no Nepali or Hindi voice gets a message instead of audio. Accessibility was checked with Lighthouse and a simulated speech engine, not with TalkBack, VoiceOver or NVDA, and not yet with blind or low-literacy users.
- Rules cover a limited set of well-sourced checks, so "no red flags" does not mean a contract is safe.
- Agency status is read live from DoFE at check time and refreshed every 6 hours. DoFE has no notification feed, so this is not an instant push. If DoFE is unreachable the app uses its last copy and says so. If DoFE changes its website's internal lookup, the sync fails visibly in GitHub Actions and the app keeps its last copy.
- GitHub pauses scheduled workflows in repositories with no activity for 60 days.
- Name matching can miss; the licence number is more reliable.
- The promise check compares only what the user types. The `/verify` questions are our reading of the Act and DoFE's pages and should be reviewed by a lawyer or a migrant-rights organisation before real-world use.
- Please confirm with DoFE that reading its public register this way is acceptable before wide public use.

## Privacy

See [/privacy](https://raksha.amplify.app/privacy) in the app. In short: the uploaded file is held in memory for one request and never stored; for a signed-in user only the result is saved, and the owner can delete it (and its share link) from the result page. A check without an account is not saved at all; only a daily one-way hash of the network address is kept for two days, to count the limit. Bedrock does not share prompts or outputs with model providers or use them for training, [according to AWS](https://repost.aws/knowledge-center/amazon-bedrock-model-data-use).

## Map data credits

District and province boundaries: [openknowledgenp/localboundaries](https://github.com/openknowledgenp/localboundaries) (MIT). Nepali and English names: [open-admin-data/nepal-administrative-divisions](https://github.com/open-admin-data/nepal-administrative-divisions) (CC BY 4.0).

## License

[MIT](LICENSE). The DoFE register data is public information copied from the Department of Foreign Employment's own site, and the sample contracts are invented.

