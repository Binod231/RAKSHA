# Raksha: a contract guardian for Nepali migrant workers, built on AWS Amplify Gen 3

#social-good

## Overview

Raksha (रक्षा, "protection") lets a Nepali worker photograph a foreign-employment contract and get three things back in about twelve seconds: the key terms in plain Nepali, a list of red flags checked against Nepal's published rules (each with a source link), and a drafted complaint letter addressed to the Department of Foreign Employment. It also gives a verdict (safe, risky or do not sign), the questions to ask before signing, and a read-only link a family member can open. It is decision support, not legal advice, and the demo uses synthetic contracts only.

Live app: https://preview-v4l6--raksha.amplify.app · Code: https://github.com/Binod231/RAKSHA

## The problem

Many Nepalis leave each year for Malaysia and the Gulf. Many sign contracts in English or Arabic that they cannot read, and many pay recruitment fees that Nepali policy does not allow. Amnesty International's 2017 survey found that almost two-thirds of the Nepali workers it surveyed in Nepal and Malaysia had paid excessive or illegal fees. Since July 2015 Nepal's free-visa free-ticket policy requires employers in seven countries (Malaysia, Qatar, Saudi Arabia, UAE, Kuwait, Bahrain, Oman) to pay for the visa and air ticket, and caps the agency's service charge at NPR 10,000. A worker who does not know that has no reason to refuse when an agent asks for NPR 85,000.

## How it works, and the choice that matters most

The first version of the idea was "ask an AI whether this contract is bad". We dropped that. A language model can be fluent and wrong, and a wrong "this is fine" can cost someone years of wages.

So the model does one narrow job: read the document and fill a fixed schema of facts (wage, hours, fees, deductions, passport handling, duration, agency, destination). We force this with Bedrock's Converse API and a required tool call, then validate the result with a Zod schema. A plain TypeScript rules engine then decides the red flags. Each rule maps to a source: a section of the Foreign Employment Act 2064 (2007), the free-visa free-ticket policy, or the ILO indicators of forced labour. I read the section numbers from the text of the Act rather than from summaries, and the app tells the user to confirm fee limits and phone numbers with the Department.

This split has a practical benefit: the rules can be reviewed and tested without the model, and the same three synthetic contracts produce the same verdicts every time. In the real pipeline, the "bad" contract (passport kept, NPR 85,000 service charge, 12-hour days, revoked agency) is rated "do not sign", the "risky" one is "risky", and the clean one is "safe".

## How we used Amplify Gen 3

- **Hosting** for a Next.js 16 app with server routes, deployed with `aws amplifygen3 deploy`.
- **Auth** with email and password. Analysis requires sign-in because every call bills Bedrock, and deployed URLs are public.
- **Managed Postgres with row level security.** The `analyses` table lets users read and delete their own rows, and update only the share token. Browsers have no insert grant, so results cannot be forged. The server saves results as `service_role` after checking the session. The `agencies` table is public read-only sample data.
- **Bedrock integration**, pinned to a single inference profile, so the app's server role can call that model and nothing else.
- **Preview and production environments**, and a local stack with Docker for development.

## The "aha" moment

Our first extraction returned a verdict but dropped fields: the agency name and contract length were missing on two of three contracts, so the rules engine raised false flags ("no agency named"). The cause was in the schema. Optional fields let the model skip them. Making every field required but nullable, and adding a few lines to the prompt about what counts as "notice given", fixed it. All three contracts then matched the expected verdicts.

## A tip

When Bedrock returns "Model use case details have not been submitted", test with `aws bedrock-runtime converse` before you build around a model. Claude models worked in an earlier check but later required Anthropic's use-case form for our account. Nova Pro worked immediately, so we switched, kept the model id in an environment variable, and added a fixed Nepali glossary to the prompt so terms like "service charge" and "visa fee" stay consistent. Also test on your real deployment in a headless browser: it caught nothing here, but it is the only way to know that sign-in, the session cookie and the share link work together.

## Lessons learned

1. Let the model extract and let code decide. It makes the product easier to trust and test.
2. Force structured output and validate it. Required-but-nullable fields beat optional ones.
3. Do not store what you do not need. The uploaded file lives in memory for one request.
4. Label sample data everywhere. We could not reach the Department's licence list, so the agency list is invented and marked as sample in the UI and the README.
5. Model Nepali quality varies. Check with real terms, and keep a glossary.

## Cost

Nova Pro on Bedrock costs $0.80 per million input tokens and $3.20 per million output tokens. We estimate about one US cent per analysis (not yet confirmed against Cost Explorer), and a per-user limit of 10 analyses a day caps abuse. Hosting and the backend run on the Amplify free Basic plan.

## What is next

Real licence data from the Department once it is available, Nepali voice read-out for low-literacy users, and a review of the rules by a migrant-rights organisation before any real-world launch.
