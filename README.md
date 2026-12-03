# Raksha (रक्षा): a contract guardian for Nepali migrant workers

> Photograph a foreign-employment contract. Raksha explains it in plain Nepali, flags red flags against Nepal's foreign-employment rules (each with a source), and drafts a complaint letter.

Category: **#social-good** · Built on **AWS Amplify Gen 3** + **Amazon Bedrock** · Hackathon entry

**Decision support, not legal advice.** Raksha reads a contract and points out terms that conflict with Nepal's published rules. It does not replace the Department of Foreign Employment (DoFE) or a lawyer. The demo uses synthetic contracts only, and the agency list is invented sample data.

## The problem

Workers leaving Nepal for Malaysia and the Gulf often sign contracts in a language they cannot read. Amnesty International's 2017 survey found that [almost two-thirds of Nepali workers surveyed in Nepal and Malaysia paid excessive or illegal recruitment fees](https://www.amnesty.org/en/latest/news/2017/12/nepal-migrant-workers-failed-by-government-exploited-by-businesses-2/). Since July 2015 Nepal's free-visa free-ticket policy has required employers in seven countries to pay for the visa and air ticket, and caps the agency service charge at NPR 10,000. Many workers do not know this when an agent asks for NPR 100,000.

## What it does

1. The worker photographs or uploads a contract (PDF, PNG, JPEG, WebP, up to 5 MB).
2. **Amazon Bedrock** (Nova Pro, via the Converse API with forced tool use) extracts facts: wage, hours, housing, deductions, fees, duration, termination, passport handling, destination, agency.
3. The terms are explained in Nepali with an English fallback (one-tap toggle).
4. A **rules engine written in TypeScript** decides the red flags. The model never decides what is illegal; it only extracts. Every flag cites a source.
5. Verdict: **Safe / Risky / Do not sign**, questions to ask before signing, and a drafted complaint letter addressed to DoFE with the offices to contact.
6. The agency is checked against a **sample** list (labelled as sample data everywhere).
7. Signed-in users keep a history and can create a read-only **share link** for family.

Impact line on every result: "N red flags found · checked in S seconds". Home page shows live totals.

## Architecture and Amplify mapping

```
Browser (Next.js 16, React 19, Tailwind 4)
  │  sign-up / sign-in (email + password)          ──► Amplify Gen 3 Auth
  │  history, share token, delete (RLS-protected)  ──► Amplify Gen 3 Data API (managed Postgres)
  └─ POST /api/analyze (file in memory only)
        │ createServerAuth: is the user signed in?  ──► Amplify Auth session cookie
        │ rate limit: 10 analyses / user / day      ──► `analyses` table
        │ Bedrock Converse (document / image input) ──► Amplify Bedrock integration (pinned model)
        │ rules engine + agency check + complaint   ──► deterministic TypeScript, cited sources
        └ save result (service_role, server only)   ──► Amplify Data API
Hosting + SSR + routes: Amplify Gen 3 (adapter-nextjs), preview and production environments
```

| Amplify Gen 3 feature | Use in Raksha |
|---|---|
| Hosting for Next.js (SSR + route handlers) | Whole app, `aws amplifygen3 deploy` |
| Managed Postgres + migrations | `migrations/*_create_analyses.sql`, `*_create_agencies.sql` |
| Row level security | Owners read and delete only their rows; `analyses` has no insert grant for browsers; users may update only `share_token`; `agencies` is public read-only |
| Auth (email + password) | Sign-in required to analyse (protects Bedrock spend) and to save history |
| Bedrock integration | `aws amplifygen3 integration connect bedrock`, pinned to one inference profile, least-privilege IAM |
| Environments | `preview` for judging and testing, `production` for release |
| Local stack | `aws amplifygen3 local run` for development |

### Privacy and safety choices

- **The raw file is never stored.** It lives in the request's memory, goes to Bedrock, and is discarded. Only extracted terms and results are saved.
- Share links use a 128-bit random token; sharing can be turned off at any time. The share API never returns the owner id.
- Rules, not the LLM, decide flags. The prompt tells the model to treat document text as data and ignore instructions inside it.
- Server-only secrets and credentials; the browser gets only the publishable key.
- Security headers set in `next.config.ts`. Uploads are checked by their real bytes (not the browser MIME type) and capped at 5 MB.

## The rules (all cited in the app at `/rules`)

| Rule | Source |
|---|---|
| Employer pays visa and air ticket for Malaysia, Qatar, Saudi Arabia, UAE, Kuwait, Bahrain, Oman | Free-visa free-ticket policy, July 2015 ([ILO case study](https://www.ilo.org/media/284141/download), [Kathmandu Post](https://kathmandupost.com/money/2023/05/11/task-force-studying-effectiveness-of-free-visa-free-ticket-policy)) |
| Agency service charge at most NPR 10,000 | same |
| Fees only as in the contract, with a receipt; charging above the limit is punishable (s. 24, 53) | [Foreign Employment Act 2064 (2007)](https://www.ilo.org/sites/default/files/wcmsp5/groups/public/@asia/@ro-bangkok/@sro-new_delhi/documents/genericdocument/wcms_300684.pdf) |
| Contract must be made clear to the worker, translated into Nepali and certified by DoFE (s. 25) | Act |
| Only licensed institutions may recruit (s. 10, 11) | Act |
| Complaints to DoFE (s. 35, 36), one-year limit (s. 60), Tribunal (s. 64) | Act |
| Retention of passport, penalties for leaving, excessive overtime | [ILO indicators of forced labour](https://www.ilo.org/sites/default/files/2025-11/ILO%20Indicators%20of%20Forced%20Labour%202025.pdf) |

Section numbers were read from the Act's text. Fee limits and phone numbers can change: users are told to confirm with DoFE. The 1141 call-centre number comes from a 2019 news report and is labelled that way. `dofe.gov.np` was not reachable during development, so **no real licence data is included**.

## Run it

```bash
export PATH=$HOME/.local/bin:$PATH      # AWS CLI >= 2.43 with `amplifygen3`
npm install
aws amplifygen3 local run               # needs Docker; starts backend + dev server
```

Deploy:

```bash
aws amplifygen3 integration connect bedrock --name raksha_ai --app raksha --env preview --arn <inference-profile-arn>
aws amplifygen3 deploy                  # preview
aws amplifygen3 deploy -e production    # after review
```

Bedrock model: `us.amazon.nova-pro-v1:0` (set by the integration as `BEDROCK_MODEL_ID`). Claude models gave better Nepali in testing but need Anthropic's one-time use-case form on the account.

Tests: `node scripts/check-rls.mjs` signs up two throwaway users and verifies row level security (run on local or preview only). Sample PDFs are in `public/samples/` (HTML sources in `scripts/samples/`).

## Cost

Nova Pro on Bedrock in us-east-1 costs [$0.80 per million input tokens and $3.20 per million output tokens](https://aws.amazon.com/nova/pricing/) (third-party trackers agree; confirm on the AWS page). Estimate, not yet measured from billing: a one-page contract is roughly 4,000 input tokens (document, prompt, schema) and 1,500 to 2,000 output tokens, so about **$0.01 per analysis**. Each analysis takes 11 to 16 seconds. The cap of 10 analyses per user per day limits worst-case spend per account to about $0.10 a day. Amplify Gen 3 hosting and backend run on the free Basic plan. Check the Bedrock line in AWS Cost Explorer after the demo to replace this estimate with the real figure.

## Limits

- Extraction by a language model can be wrong. Every result shows the quoted text it relied on, and the app tells users to verify.
- Nova Pro's Nepali is good but not perfect; a fixed glossary keeps key terms consistent.
- Rules cover a limited set of well-sourced checks, so "no red flags" does not mean a contract is safe.
- Sample agency data only.

## Team

Three developers from Nepal.
