# Demo video script (target 2:40, hard limit 3:00)

Use the preview/production URL on a phone-sized browser window. Synthetic contracts only. Record Nepali narration with English captions.

| Time | Screen | Say |
|---|---|---|
| 0:00 | Photo: a worker holding a paper contract | "Many Nepalis sign work contracts they cannot read. Amnesty found almost two-thirds of surveyed workers paid excessive or illegal fees." |
| 0:15 | Home page, Nepali, then tap English | "This is Raksha. It reads a contract and tells the worker, in Nepali, what to watch out for. It is decision support, not legal advice." |
| 0:30 | Sign up, then Analyze page, show the privacy line | "Sign-in protects our AI budget. The file is read once and never stored." |
| 0:45 | Upload `sample-contract-bad.pdf`, show the progress steps | "Amazon Bedrock reads the PDF and extracts the terms. About twelve seconds." |
| 1:05 | Result: red banner "Do not sign", impact line | "Ten red flags. The AI only extracts facts. Fixed rules in code decide the flags." |
| 1:20 | Scroll flags: passport kept, NPR 85,000 service charge, then tap the source link | "Nepal's policy caps the service charge at NPR 10,000. Every flag cites its source." |
| 1:50 | Agency check (REVOKED, labelled sample data), questions list | "The agency is checked against a sample list, clearly labelled. And here are the questions to ask before signing." |
| 2:05 | Complaint letter, Copy, offices list | "A complaint letter addressed to the Department of Foreign Employment, ready to print." |
| 2:20 | Tap Share, open link in a private window | "A family member can see the result with a read-only link." |
| 2:30 | `/` samples: show the good contract returning "No red flags" | "A clean contract is not marked as a problem." |
| 2:40 | Architecture slide: Amplify Hosting, Auth, Postgres + RLS, Bedrock integration | "Built on Amplify Gen 3: hosting, auth, Postgres with row level security, and a Bedrock integration with least-privilege access." |
| 2:52 | URL + GitHub | "Raksha. Never sign a contract you cannot read." |
