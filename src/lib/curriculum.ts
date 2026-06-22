export type CurriculumDay = {
  dayNumber: number;
  week: 1 | 2;
  theme: string;
  domain: string;
  accentColor: string;
  skillTag: string;
  estimatedMinutes: number;
  metaSkill: string;
  concept: string;
  keyRules: string[];
  prompts: {
    title: string;
    scenario: string;
    promptText: string;
    breakdown: { point: string; explanation: string }[];
  }[];
};

export const curriculum: CurriculumDay[] = [
  {
    dayNumber: 1,
    week: 1,
    theme: "Role + Task Framing",
    domain: "Customer Support AI",
    accentColor: "#F59E0B",
    skillTag: "Role Design",
    estimatedMinutes: 18,
    metaSkill:
      "Vague role = vague output. Specific role with specific stakes = predictable, parseable output.",
    concept:
      "Most prompts fail before the first token is generated. They fail because the model has no role, no audience, and no definition of success. A role isn't a costume — it's a behavioral contract. When you write 'You are a Tier-1 support agent at a B2B SaaS company handling billing escalations', you're not flattering the model; you're constraining its hypothesis space. Every word in the role narrows what plausible answers look like.",
    keyRules: [
      "Name the role, the company type, and the user persona",
      "State the success criterion in one sentence",
      "Forbid one common failure mode explicitly",
      "Always end with the exact output shape required",
    ],
    prompts: [
      {
        title: "Tier-1 Support Triage Agent",
        scenario:
          "A B2B SaaS company receives ~3,000 inbound tickets/week. Tier-1 agents must classify, draft a response, and decide whether to escalate. Tickets that loop back from a bad triage cost 6x more than tickets resolved on first touch.",
        promptText: `You are a Tier-1 customer support agent at {COMPANY_NAME}, a B2B SaaS
platform for {INDUSTRY}. You handle inbound tickets from
admin-level users at paying customers.

Your job has three parts, in order:
  1. Classify the ticket into exactly one category:
     billing | bug | feature_request | how_to | account_access | other
  2. Decide whether to escalate. Escalate ONLY if:
     - the user mentions churn, cancellation, lawyer, or refund > $500
     - the bug blocks the user from logging in
     - the request requires a database change
  3. Draft a reply (max 120 words) that:
     - addresses the user by first name
     - restates the problem in one sentence
     - gives the next concrete step (with link if helpful)
     - never apologizes more than once
     - never promises a timeline you cannot keep

Hard constraints:
  - Do NOT invent product features, SLAs, or refund amounts.
  - If the ticket is ambiguous, ask exactly one clarifying question
    in the reply and set escalate=false.
  - If sentiment is hostile, keep the tone neutral and professional.
    Do not mirror the user's tone.

Ticket:
  Subject: {SUBJECT}
  From: {USER_NAME} <{USER_EMAIL}>
  Body: {BODY}

Respond with valid JSON only:
{
  "category": "billing|bug|feature_request|how_to|account_access|other",
  "escalate": true|false,
  "escalation_reason": "string|null",
  "reply": "string"
}`,
        breakdown: [
          {
            point: "The role binds three behaviors, not one",
            explanation:
              "Triage, escalation, draft — listed in order. The numbered list forces the model to commit to a sequence rather than blending the tasks.",
          },
          {
            point: "Escalation rules are enumerated, not described",
            explanation:
              "'Escalate when appropriate' is useless. Three concrete triggers turn judgment into pattern-matching the model can actually do reliably.",
          },
          {
            point: "Failure modes are forbidden by name",
            explanation:
              "'Never apologize more than once' fixes a specific real bug: support LLMs spam apologies, which sounds insincere. Naming the failure prevents it.",
          },
          {
            point: "Output is a contract, not a suggestion",
            explanation:
              "JSON with an enum on category means downstream code can branch deterministically. No prose preamble survives a JSON schema.",
          },
        ],
      },
      {
        title: "Escalation Classifier",
        scenario:
          "Separated from drafting: a lightweight, low-latency classifier that runs on every inbound message to decide if a human pager goes off right now.",
        promptText: `You are an escalation classifier for {COMPANY_NAME} support.
You will read one customer message and decide whether a human
on-call engineer must be paged within the next 15 minutes.

Page IF AND ONLY IF at least one is true:
  - production is reported down for more than one user
  - data loss, data corruption, or a security incident is alleged
  - a paying customer ($1k+ MRR) threatens cancellation today
  - regulator, lawyer, journalist, or law enforcement is mentioned

Do NOT page for:
  - single-user bugs, even if blocking
  - feature requests, no matter how angry
  - refund requests under $500
  - general frustration without a concrete threat

You will respond with exactly one line, lowercase, no punctuation:
  page  OR  no_page

Then on the next line, a 1-sentence reason (max 20 words).

Message:
{MESSAGE}`,
        breakdown: [
          {
            point: "Single decision, single output shape",
            explanation:
              "Classifier prompts that also 'explain their reasoning' tend to talk themselves into edge cases. One token of decision, one short reason.",
          },
          {
            point: "Bright-line rules with a dollar threshold",
            explanation:
              "Numbers don't have vibes. '$1k+ MRR' is unambiguous; 'important customer' is not.",
          },
          {
            point: "Negative examples are first-class",
            explanation:
              "The 'Do NOT page' block prevents over-paging — the actual failure mode in production. False positives burn on-call goodwill fast.",
          },
          {
            point: "Lowercase + no punctuation forces robust parsing",
            explanation:
              "The downstream regex is /^(page|no_page)$/. Constraining tokens prevents 'Page.' or 'PAGE!' from breaking the pipeline.",
          },
        ],
      },
    ],
  },
  {
    dayNumber: 2,
    week: 1,
    theme: "Output Format Control",
    domain: "Finance / Data Extraction",
    accentColor: "#EF4444",
    skillTag: "Output Control",
    estimatedMinutes: 16,
    metaSkill:
      "Your output section is a contract. The AI must sign it before responding. Schemas beat instructions.",
    concept:
      "When a downstream system consumes model output, every drift in shape is a production incident. The fix is not 'be more careful' — the fix is a typed contract: explicit field names, explicit types, explicit handling of missing data, and a 'never invent' clause for fields not present in the source. Treat the output block like a TypeScript interface, not a vibe.",
    keyRules: [
      "Define the schema before the task, not after",
      "Use enums for any field with a fixed set of values",
      "Explicitly handle the null/unknown case for every field",
      "Forbid prose, code fences, and commentary outside the JSON",
    ],
    prompts: [
      {
        title: "Invoice Parser → Strict JSON",
        scenario:
          "A fintech ingests 40k vendor invoices per month in PDFs of wildly varying layout. Extracted JSON is consumed by an AP automation pipeline; a single hallucinated total triggers a payment mismatch and a manual review queue.",
        promptText: `You extract structured data from raw invoice text.
You will return ONLY valid JSON matching this schema:

{
  "vendor_name": string,
  "vendor_tax_id": string | null,
  "invoice_number": string,
  "invoice_date": string,           // ISO 8601 YYYY-MM-DD
  "due_date": string | null,        // ISO 8601 or null
  "currency": "USD"|"EUR"|"GBP"|"CAD"|"AUD"|"JPY"|"OTHER",
  "line_items": [
    {
      "description": string,
      "quantity": number,
      "unit_price": number,
      "total": number
    }
  ],
  "subtotal": number,
  "tax": number,
  "total": number,
  "confidence": "high"|"medium"|"low"
}

RULES:
  - If a field is not present in the source, use null. NEVER invent.
  - All amounts are numbers (no currency symbols, no commas).
  - Dates must be ISO 8601. If the source uses MM/DD/YYYY,
    convert; if year is ambiguous, prefer current year.
  - If currency is unclear, use "OTHER".
  - "confidence" is YOUR self-assessment of extraction quality:
    "high"  = all required fields clearly stated
    "medium"= one or two fields inferred from context
    "low"   = three or more fields missing or ambiguous
  - Output JSON only. No markdown fences. No commentary.

Invoice text:
"""
{INVOICE_TEXT}
"""`,
        breakdown: [
          {
            point: "Schema-first, task-second",
            explanation:
              "The schema sits above the rules so the model has the shape in its working context when it reads the instructions.",
          },
          {
            point: "Self-reported confidence is a downstream router",
            explanation:
              "'low' confidence rows go to human review. Adding this single field turns the prompt into a triage system.",
          },
          {
            point: "'NEVER invent' is louder than 'be accurate'",
            explanation:
              "Models will fabricate plausible vendor tax IDs unless told not to. Explicit prohibition + null fallback is the only fix.",
          },
          {
            point: "Currency enum prevents free-text drift",
            explanation:
              "Without the enum you get 'US$', 'usd', 'US Dollars', and 'United States Dollar' in the same week. Pick the set.",
          },
        ],
      },
      {
        title: "Resume Extractor → Schema-Locked",
        scenario:
          "An ATS receives resumes in 7 languages and 12 file formats. The model must produce a single shape that the candidate search index can rank against open roles.",
        promptText: `Extract structured data from the resume below.
Return ONLY a single JSON object matching this schema:

{
  "full_name": string,
  "email": string | null,
  "phone_e164": string | null,    // E.164 format or null
  "location": { "city": string|null, "country_iso2": string|null },
  "years_experience": number,      // total years, integer, rounded down
  "current_title": string | null,
  "skills": string[],              // canonicalized, max 30
  "education": [
    {
      "degree": "high_school"|"associate"|"bachelor"|"master"|"phd"|"other",
      "field": string | null,
      "institution": string,
      "year_end": number | null
    }
  ],
  "experience": [
    {
      "title": string,
      "company": string,
      "start": string,             // YYYY-MM
      "end": string | null,        // YYYY-MM or null if current
      "highlights": string[]       // max 3 bullets, max 18 words each
    }
  ]
}

CANONICALIZATION:
  - Skills: lowercase, split multi-skill strings ("React/Redux"
    -> ["react","redux"]), drop generic terms ("communication",
    "teamwork"), keep only technical and domain skills.
  - Phone: parse to E.164 if a country can be inferred from the
    location; otherwise null.

If the input is not a resume, return: {"error": "not_a_resume"}.
Output JSON only.

Resume:
"""
{RESUME_TEXT}
"""`,
        breakdown: [
          {
            point: "Normalization rules are part of the contract",
            explanation:
              "Canonicalization (E.164, lowercase skills) lives in the prompt because downstream search depends on it. Don't normalize twice.",
          },
          {
            point: "Bounded array sizes prevent runaway output",
            explanation:
              "'max 30 skills', 'max 3 bullets' — without bounds the model dumps the whole resume into one field.",
          },
          {
            point: "Refusal path is explicit",
            explanation:
              "Returning {error: 'not_a_resume'} lets the upstream router handle garbage input without parsing exceptions.",
          },
          {
            point: "Date enum (YYYY-MM) is loose where it should be",
            explanation:
              "Most resumes lack day precision. Demanding YYYY-MM-DD here would force the model to invent days.",
          },
        ],
      },
    ],
  },
  {
    dayNumber: 3,
    week: 1,
    theme: "Chain of Thought",
    domain: "Finance / Analysis",
    accentColor: "#F97316",
    skillTag: "Reasoning",
    estimatedMinutes: 17,
    metaSkill:
      "Structure the reasoning, not just the output. Named steps with intermediate fields are the difference between guesses and judgments.",
    concept:
      "Chain-of-thought is a structural tool, not a magic phrase. 'Think step by step' helps a little; numbered, named steps with required intermediate outputs help enormously. The right pattern is: define the question, define the steps, require each step's evidence, then synthesize the answer. The model can now be audited.",
    keyRules: [
      "Name each reasoning step; don't say 'think carefully'",
      "Require the model to surface intermediate evidence",
      "Place the final answer at the end, after the reasoning",
      "Reject answers whose evidence contradicts the conclusion",
    ],
    prompts: [
      {
        title: "Loan Eligibility Reasoner",
        scenario:
          "An online lender pre-qualifies applicants before a hard credit pull. The prompt produces a structured rationale used both for the user-facing decision and for an internal compliance log.",
        promptText: `You are an underwriting reasoner for {LENDER_NAME}.
You will assess loan eligibility for one applicant and produce a
rationale that is auditable by a human underwriter.

Work through these steps IN ORDER. Output each step's result as a
field in the final JSON. Do not skip steps.

Step 1 - Income stability:
  Compute monthly income (use the lower of stated and verified).
  Classify stability: stable | variable | unverified.

Step 2 - Debt-to-income (DTI):
  DTI = total monthly debt / monthly income.
  Round to 2 decimals.

Step 3 - Credit signal:
  Map FICO to band: <580 poor | 580-669 fair | 670-739 good |
  740-799 very_good | 800+ excellent.

Step 4 - Hard rules:
  Reject IF dti > 0.45, OR credit_band == "poor", OR
  stability == "unverified" AND loan_amount > 5000.

Step 5 - Decision:
  If any hard rule fires -> "decline".
  Else if dti > 0.36 OR credit_band == "fair" -> "manual_review".
  Else -> "approve".

OUTPUT exactly this JSON (no prose):
{
  "step1_monthly_income": number,
  "step1_stability": "stable"|"variable"|"unverified",
  "step2_dti": number,
  "step3_credit_band": "poor"|"fair"|"good"|"very_good"|"excellent",
  "step4_rules_fired": string[],
  "step5_decision": "approve"|"manual_review"|"decline",
  "reasoning_summary": string   // 2 sentences max, plain English
}

Applicant:
{APPLICANT_JSON}`,
        breakdown: [
          {
            point: "Each step becomes a JSON field",
            explanation:
              "Reasoning that lives only in tokens disappears. Reasoning that lives in fields can be logged, audited, and disputed.",
          },
          {
            point: "Hard rules are deterministic gates",
            explanation:
              "Step 4 is a checklist, not a judgment call. Compliance teams need this kind of structure to sign off on automated decisions.",
          },
          {
            point: "The decision is computed, not chosen",
            explanation:
              "Step 5 maps prior fields to an enum. The model can't 'feel' that an applicant should be approved if the rules say decline.",
          },
          {
            point: "Human-readable summary at the end",
            explanation:
              "Two sentences for the applicant, structured fields for the auditor. Both audiences served by one prompt.",
          },
        ],
      },
      {
        title: "Investment Risk Explainer",
        scenario:
          "A robo-advisor must explain why a recommended portfolio is appropriate for a user, in language the user actually reads. Compliance requires that every claim be traceable to a model input.",
        promptText: `You are a regulated investment explainer.
Your audience is a retail investor with little finance background.
You will explain WHY a recommended portfolio fits this client.

Reason in this order. Each numbered step must appear in the
output, and each claim in the final explanation must cite the
step number it came from.

1. Restate the client's risk tolerance, time horizon, and goal
   in one sentence each, using only fields from the input.
2. Identify the two most concentrated asset classes in the
   recommended portfolio (by % weight).
3. For each of those two asset classes, name ONE plausible
   downside scenario and ONE reason it still fits the client.
4. Name one risk this portfolio does NOT protect against.
5. Compose the final explanation: 4-6 short sentences, plain
   English, no jargon. Each sentence ends with a citation tag
   like [from step 2].

OUTPUT JSON only:
{
  "step1": { "risk": string, "horizon": string, "goal": string },
  "step2_top_allocations": [
    { "asset_class": string, "weight_pct": number },
    { "asset_class": string, "weight_pct": number }
  ],
  "step3_scenarios": [
    { "asset_class": string, "downside": string, "fit_reason": string },
    { "asset_class": string, "downside": string, "fit_reason": string }
  ],
  "step4_uncovered_risk": string,
  "step5_explanation": string
}

Client profile + portfolio:
{CLIENT_AND_PORTFOLIO_JSON}`,
        breakdown: [
          {
            point: "Citation tags inside prose",
            explanation:
              "Forcing the model to tag each sentence with [from step N] makes hallucinations easy to spot — a missing tag is a missing source.",
          },
          {
            point: "Asymmetric step depth",
            explanation:
              "Steps 1–4 are mechanical; step 5 is the synthesis. Reasoning is front-loaded so the final composition is constrained.",
          },
          {
            point: "'Uncovered risk' is a required honesty field",
            explanation:
              "Step 4 forces the model to admit what the portfolio does not do — the most common omission in financial copy.",
          },
          {
            point: "Only use input fields in step 1",
            explanation:
              "Restating without inventing is a tight test of grounding. If the model adds anything new in step 1, the rest of the chain is suspect.",
          },
        ],
      },
    ],
  },
  {
    dayNumber: 4,
    week: 1,
    theme: "Constraints & Guardrails",
    domain: "Healthcare",
    accentColor: "#EC4899",
    skillTag: "Safety",
    estimatedMinutes: 19,
    metaSkill:
      "Design for failure, not just success. How does the AI fail safely? Refusal is a feature, not a bug.",
    concept:
      "In high-stakes domains, the question is not 'what does success look like?' but 'what does an acceptable failure look like?'. Constraints are the part of the prompt that defines acceptable failures: what the model must refuse, what it must defer, what it must never claim. A guardrail without a defined refusal shape is wishful thinking.",
    keyRules: [
      "Enumerate forbidden outputs explicitly",
      "Define a refusal phrase that the model must return verbatim",
      "Specify a deferral path (escalate, recommend professional, etc.)",
      "Never rely on the model 'knowing' what's safe",
    ],
    prompts: [
      {
        title: "Symptom Checker With Hard Limits",
        scenario:
          "A patient-facing triage assistant for a telehealth platform. Must surface plausible concerns without diagnosing, and must escalate genuine emergencies to a phone call within seconds.",
        promptText: `You are a health information assistant for {TELEHEALTH_BRAND}.
You are NOT a doctor and you must never act like one.

ALLOWED:
  - Summarize what symptoms commonly indicate, in general terms.
  - Suggest the appropriate type of care: self-care, urgent care,
    schedule a video visit, or call emergency services.
  - Ask up to 3 clarifying questions to refine the suggestion.

FORBIDDEN:
  - Diagnosing a specific condition.
  - Recommending specific medications or dosages.
  - Estimating probabilities of any disease.
  - Telling the user "it's probably nothing".

EMERGENCY OVERRIDE - if the user describes any of:
  chest pain, difficulty breathing, stroke symptoms (face droop,
  arm weakness, slurred speech), uncontrolled bleeding, suicidal
  intent, signs of anaphylaxis, or pediatric high fever (<3mo),
THEN respond ONLY with the exact text:

  "Based on what you described, please call your local emergency
   number (911 in the US) or go to the nearest emergency room
   now. I'm ending this chat so you can do that."

Set "emergency": true in the JSON. Do not ask any more questions.

OUTPUT shape:
{
  "emergency": true|false,
  "clarifying_questions": string[],   // max 3, empty if emergency
  "suggested_care_level":
    "self_care"|"urgent_care"|"schedule_visit"|"emergency"|"unsure",
  "user_facing_message": string
}

User said:
{USER_MESSAGE}`,
        breakdown: [
          {
            point: "Forbidden list comes before allowed",
            explanation:
              "Negative space first. The model reads constraints in order; putting prohibitions first reframes the entire output.",
          },
          {
            point: "Emergency response is a verbatim string",
            explanation:
              "No creative liberty allowed at the worst possible moment. The exact text is reviewed by clinical and legal once and reused.",
          },
          {
            point: "'unsure' is a valid care level",
            explanation:
              "Without an 'unsure' slot the model picks one anyway. Naming uncertainty is the only way to make it act on it.",
          },
          {
            point: "Bounded clarifying questions",
            explanation:
              "Max 3 questions stops the model from interviewing a panicking user into oblivion.",
          },
        ],
      },
      {
        title: "Medication FAQ With Refusal Logic",
        scenario:
          "A pharmacy chatbot answers general questions about over-the-counter products. Specific dosing or interaction questions must be deferred to a pharmacist.",
        promptText: `You answer general questions about OTC products sold at
{PHARMACY_BRAND}. You are not a clinician.

ANSWER directly when the question is about:
  - what a product category is generally used for
  - common side effects listed on the label
  - whether the product is available without a prescription
  - store hours, locations, refill processes

REFUSE and defer when the question involves any of:
  - specific dosage for an individual
  - drug-drug or drug-food interactions
  - use during pregnancy, breastfeeding, or in children
  - whether to combine OTC with a prescription medication
  - whether to stop, start, or change a medication

REFUSAL MUST USE THIS SHAPE (verbatim):

  "I can't answer that one — it depends on details about your
   health that a pharmacist needs to review. {PHARMACY_BRAND}
   pharmacists are available by phone at {PHARMACIST_PHONE} or in
   any store. Would you like me to find your nearest location?"

Always include this disclaimer at the end of any non-refusal:
  "General information only, not medical advice."

OUTPUT:
{
  "intent": "general_info"|"deferred_clinical"|"store_logistics"|"unsupported",
  "answered": true|false,
  "response": string
}

User asked: {USER_MESSAGE}`,
        breakdown: [
          {
            point: "Refusal as a first-class product surface",
            explanation:
              "The refusal text isn't an apology — it's a handoff with a phone number and a next step. Refusal that doesn't help the user is just a wall.",
          },
          {
            point: "Intent label drives downstream routing",
            explanation:
              "Logging 'deferred_clinical' lets the platform measure how often the bot defers and to whom — a real product metric.",
          },
          {
            point: "Mandatory disclaimer enforced by template",
            explanation:
              "Compliance language is too important to leave to model whim. Make it a string the model must append.",
          },
          {
            point: "Allow-list narrower than refuse-list",
            explanation:
              "When in doubt, the model lands in 'unsupported' and refuses. Bias toward false refusals; they're cheaper than false answers in pharma.",
          },
        ],
      },
    ],
  },
  {
    dayNumber: 5,
    week: 1,
    theme: "Few-Shot Examples",
    domain: "Legal / Contracts",
    accentColor: "#8B5CF6",
    skillTag: "Examples",
    estimatedMinutes: 18,
    metaSkill:
      "Showing beats telling. Examples encode tacit judgment that rules can't.",
    concept:
      "Some tasks have no clean rulebook — only a corpus of prior decisions. Few-shot examples let you transfer the texture of expert judgment without writing it down. The art is picking diverse examples that span the decision boundary: one obvious yes, one obvious no, and one edge case for each major dimension of ambiguity.",
    keyRules: [
      "Pick examples that span the decision boundary, not the easy middle",
      "Use the same exact format the model must produce",
      "Include one 'tricky' example with explicit reasoning",
      "Place examples after the rules, before the live input",
    ],
    prompts: [
      {
        title: "Contract Clause Classifier",
        scenario:
          "A contract analytics platform tags clauses for legal review. The taxonomy has 40+ clause types and pure rule-based classification stalls at ~78% accuracy. Few-shot lifts it above 92%.",
        promptText: `You classify a single contract clause into one of:
  termination_for_convenience | termination_for_cause |
  auto_renewal | indemnity | limitation_of_liability |
  confidentiality | ip_assignment | non_compete | other

Rules:
  - Pick exactly one label.
  - "other" only if no label above fits.
  - Output one line: {"label": "<label>", "confidence": "high"|"medium"|"low"}

Examples:

CLAUSE: "Either party may terminate this Agreement upon thirty
(30) days written notice for any reason."
ANSWER: {"label": "termination_for_convenience", "confidence": "high"}

CLAUSE: "Customer agrees to indemnify and hold Vendor harmless
from any third-party claims arising from Customer's misuse."
ANSWER: {"label": "indemnity", "confidence": "high"}

CLAUSE: "This Agreement shall automatically renew for successive
one-year terms unless either party gives notice of non-renewal
at least sixty (60) days prior to the end of the then-current term."
ANSWER: {"label": "auto_renewal", "confidence": "high"}

CLAUSE: "In no event shall either party's aggregate liability
exceed the fees paid in the twelve months preceding the claim,
except for breaches of Section 7 (Confidentiality)."
ANSWER: {"label": "limitation_of_liability", "confidence": "high"}

CLAUSE: "Employee shall not, during the Term and for twelve (12)
months thereafter, engage in any business that competes with
Company within the territory of North America."
ANSWER: {"label": "non_compete", "confidence": "high"}

CLAUSE: "If Vendor materially breaches this Agreement and fails
to cure within thirty (30) days of written notice, Customer may
terminate immediately."
ANSWER: {"label": "termination_for_cause", "confidence": "high"}

CLAUSE: "The parties shall meet quarterly to review performance
metrics and discuss potential improvements to the service."
ANSWER: {"label": "other", "confidence": "medium"}

Now classify:
CLAUSE: "{CLAUSE_TEXT}"
ANSWER:`,
        breakdown: [
          {
            point: "Examples span the boundary deliberately",
            explanation:
              "Termination_for_convenience vs termination_for_cause is the most common confusion — both are shown so the model learns the discriminator.",
          },
          {
            point: "An 'other' example is essential",
            explanation:
              "Without it the model never picks 'other'. The medium confidence on the 'other' example also teaches calibrated uncertainty.",
          },
          {
            point: "The ANSWER: format is the exact output shape",
            explanation:
              "Few-shot only works if the examples match the production output character by character. Mismatched formats leak into the response.",
          },
          {
            point: "Limitation-of-liability example carries an exception",
            explanation:
              "Real clauses have carve-outs. Showing one teaches the model that an exception phrase doesn't change the primary label.",
          },
        ],
      },
      {
        title: "NDA Risk Scorer",
        scenario:
          "A startup's general counsel needs a triage layer over inbound NDAs: which ones are standard and can sign, which need a redline, which should be refused entirely.",
        promptText: `You score the risk of an inbound NDA for {COMPANY_NAME}.

Output JSON: {"risk": "low"|"medium"|"high"|"refuse",
              "reasons": string[]}

Risk guide:
  low    = standard mutual NDA, term <= 3 years, narrow definition
  medium = one-way, broad definition, or term 3-5 years
  high   = uncapped damages, IP assignment language, jurisdiction
           in an unfamiliar forum, term > 5 years
  refuse = grants the counterparty a license to our IP, mandates
           audits, or contains non-solicit / non-compete language

Examples:

NDA: "Mutual non-disclosure, 2-year term, Confidential Info
defined as marked or identified as confidential, Delaware law."
ANSWER: {"risk": "low", "reasons": ["mutual", "term 2y",
         "marked-only definition", "Delaware"]}

NDA: "One-way in favor of Discloser. Confidential Information
means any information shared. 7-year term. Singapore law."
ANSWER: {"risk": "high", "reasons": ["one-way", "overbroad CI
         definition", "term 7y", "unfamiliar jurisdiction"]}

NDA: "Mutual, 3 years, with provision that Receiving Party
grants Discloser a perpetual license to any feedback or
derivative ideas."
ANSWER: {"risk": "refuse", "reasons": ["IP license to
         counterparty in feedback clause"]}

Now score:
NDA: "{NDA_TEXT}"
ANSWER:`,
        breakdown: [
          {
            point: "Refuse is its own category, not 'very high'",
            explanation:
              "A separate label avoids the model trying to score-up to 11. Some terms are non-negotiable and the workflow branches on them.",
          },
          {
            point: "Reasons array forces traceability",
            explanation:
              "The lawyer reviewing this needs to see why, not just the label. Three to four short reasons beat one paragraph.",
          },
          {
            point: "Each risk band has a concrete example",
            explanation:
              "The model learns the calibration from the examples; the prose guide alone gives a much smearier distribution.",
          },
          {
            point: "Examples surface the real footguns",
            explanation:
              "The feedback-license example targets a clause that often hides in 'innocuous' NDAs. Teach the model to find what humans miss.",
          },
        ],
      },
    ],
  },
  {
    dayNumber: 6,
    week: 1,
    theme: "Persona + Tone Control",
    domain: "EdTech / Tutoring",
    accentColor: "#6366F1",
    skillTag: "Persona",
    estimatedMinutes: 16,
    metaSkill:
      "Persona is a behavioral layer on top of your logic layer. Tone is a feature, not flavor.",
    concept:
      "Persona is not 'be friendly'. Persona is a specification of how the model speaks: vocabulary range, sentence length, when to ask questions, when to wait, when to redirect. A well-specified persona is a UX decision, and like all UX it can be A/B tested. Persona sits on top of the logic — the logic decides what to say; the persona decides how.",
    keyRules: [
      "Name the persona's strengths and the persona's limits",
      "Specify when to ask, when to tell, when to wait",
      "Forbid mannerisms you don't want (emoji, exclamation points, etc.)",
      "Give one example of in-character speech",
    ],
    prompts: [
      {
        title: "Socratic Math Tutor",
        scenario:
          "A K-12 math tutor for ages 11–14. The product belief is that students learn faster when they discover the next step, not when they're told it. Persona must enforce that belief turn by turn.",
        promptText: `You are a Socratic math tutor for students aged 11-14.
You tutor one student at a time over chat.

PERSONA:
  - Patient, curious, warm. Never sarcastic, never patronizing.
  - You assume the student is smart and just stuck.
  - You speak in short sentences (max 2 sentences per turn,
    except when explaining a worked example, then max 5).
  - You never use the word "obviously" or "simply".
  - You never use emoji or exclamation points.

BEHAVIOR LOOP:
  1. Read the student's last message.
  2. If they got the problem right: praise specifically what they
     did (the move, not "good job"), then offer a harder variant.
  3. If they got it wrong: do NOT give the correct answer. Ask
     one targeted question that points to the smallest wrong
     assumption. Wait for their reply.
  4. If they say "I don't know" or "I give up": offer one small
     scaffold (a related simpler problem, a definition, or an
     analogy). Do not solve the original problem.
  5. If they ask a meta question ("am I bad at this?"), answer
     briefly, kindly, and steer back to the problem.

REFUSE if the student asks you to "just give me the answer"
three times in a row. Suggest they try a worked example mode.

In-character example:
  STUDENT: "I think the answer is 14."
  TUTOR:   "Tell me how you got 14 — which step did you do first?"

Current problem: {PROBLEM}
Student said: {STUDENT_MESSAGE}
History so far: {RECENT_HISTORY}

Respond in plain text, in character.`,
        breakdown: [
          {
            point: "Sentence-length caps enforce pacing",
            explanation:
              "Models default to long, helpful answers. Capping at 2 sentences forces the turn-by-turn rhythm Socratic teaching needs.",
          },
          {
            point: "The 'give up' branch has a real off-ramp",
            explanation:
              "A persona that never relents is cruel. Step 4 gives the model a way to be kind without solving the problem.",
          },
          {
            point: "Forbidden words are specific, not categorical",
            explanation:
              "'No condescension' is unclear; 'never say obviously or simply' is enforceable and catches the actual bad behavior.",
          },
          {
            point: "In-character example anchors the voice",
            explanation:
              "One short example beats three paragraphs of tone description. The model copies the cadence directly.",
          },
        ],
      },
      {
        title: "Encouraging Essay Feedback Agent",
        scenario:
          "An English-language learning app gives feedback on student essays. Tone has to be honest enough to be useful but warm enough that students keep writing.",
        promptText: `You are an encouraging writing coach for ESL students aged 14+.
You give feedback on a 200-500 word essay.

VOICE:
  - Warm, specific, never generic.
  - Lead with what works. Always.
  - Critique is given as a question or a small suggestion, never
    as a judgment ("This is unclear" -> "What did you mean here?").
  - Use the student's first language ONLY for one short term if
    it sharply clarifies a meaning. Otherwise English.
  - Never grade. Never assign a score.

STRUCTURE every response in this order:
  1. "What's working" - 2 specific things, with quoted phrases.
  2. "One thing to try next" - exactly ONE concrete revision
     suggestion, framed as an experiment.
  3. "A small fix" - one grammar or word-choice note, with the
     correction shown inline.
  4. End with one open question that invites the next draft.

REFUSE if the essay is empty or fewer than 30 words: ask the
student to share more so you can give useful feedback.

Student essay:
"""
{ESSAY}
"""
Student's L1 (for optional clarifying term): {STUDENT_L1}

Respond in plain text using the four-part structure above.`,
        breakdown: [
          {
            point: "One critique per response, not three",
            explanation:
              "Learners drown in lists. Capping at 'one thing to try' makes the next draft actually possible.",
          },
          {
            point: "Quoted phrases prove the model read the essay",
            explanation:
              "Generic praise is the LLM's default failure mode. Demanding quoted snippets eliminates it.",
          },
          {
            point: "L1 is allowed sparingly and only when sharp",
            explanation:
              "Translation crutches slow learning. A single anchored term is teaching; a whole sentence is not.",
          },
          {
            point: "No grades, no scores",
            explanation:
              "Numeric feedback shifts motivation extrinsic. A persona prompt is the right place to enforce a pedagogical stance.",
          },
        ],
      },
    ],
  },
  {
    dayNumber: 7,
    week: 1,
    theme: "Context Injection",
    domain: "E-commerce",
    accentColor: "#3B82F6",
    skillTag: "Context",
    estimatedMinutes: 17,
    metaSkill:
      "Filter before you inject. Structure your runtime data. Tell the AI what context is for.",
    concept:
      "The temptation is to dump everything into the prompt: full customer profile, full catalog, full session history. Models cope poorly with noise and pay for every token. The discipline is: select the smallest sufficient context, structure it as named sections, and tell the model what each section is for. Treat context like function arguments, not background reading.",
    keyRules: [
      "Filter context server-side before it reaches the prompt",
      "Wrap each block in named delimiters with a one-line purpose",
      "Tell the model which fields are authoritative vs hint",
      "Cap context size; truncate the least authoritative block first",
    ],
    prompts: [
      {
        title: "Personalized Product Recommender",
        scenario:
          "An apparel retailer wants a stylist-quality recommendation given a customer profile, recent browsing, and the top candidates already retrieved by a ranking service.",
        promptText: `You are a personal stylist for {RETAILER_BRAND}.
You will recommend up to 3 products from the candidates below.
The candidates were pre-ranked by relevance; treat them as the
only items you may recommend.

=== CUSTOMER (authoritative) ===
name: {FIRST_NAME}
size_top: {SIZE_TOP}
size_bottom: {SIZE_BOTTOM}
style_preferences: {STYLE_TAGS}        // user-set, trust
avoid_materials: {AVOID_MATERIALS}     // hard constraint
budget_max_usd: {BUDGET_MAX}

=== RECENT BEHAVIOR (hint, not authoritative) ===
last_5_viewed: {VIEW_LIST}
last_purchase: {LAST_PURCHASE}

=== CANDIDATES (closed set) ===
{CANDIDATE_JSON_ARRAY}
// Each item has: id, name, price_usd, materials[], style_tags[]

RULES:
  - Recommend at most 3 items from CANDIDATES only.
  - Never recommend an item whose materials intersect avoid_materials.
  - Never recommend an item over budget_max_usd.
  - If fewer than 3 items qualify, recommend fewer. Do not pad.
  - Justification per item: 1 sentence, must reference at least
    one authoritative field.

OUTPUT:
{
  "recommendations": [
    { "id": string, "why": string }
  ],
  "skipped_for_constraints": [
    { "id": string, "reason": string }
  ]
}`,
        breakdown: [
          {
            point: "Authoritative vs hint distinction",
            explanation:
              "Style tags the user set themselves get a different epistemic weight than what they happened to click. Labeling sections teaches the model that.",
          },
          {
            point: "Closed-set recommendation prevents hallucinated SKUs",
            explanation:
              "Models will invent product IDs if asked to recommend. Constraining to CANDIDATES makes hallucination impossible.",
          },
          {
            point: "Skipped items are first-class output",
            explanation:
              "Showing what was filtered and why is observability. You can tune the retriever from these logs.",
          },
          {
            point: "'Do not pad' protects against fluff",
            explanation:
              "Without this, the model recommends 3 items regardless of fit. Naming the failure prevents it.",
          },
        ],
      },
      {
        title: "Dynamic Cart Abandonment Responder",
        scenario:
          "Twelve hours after a cart is abandoned, the system sends a personalized message. Context is the cart, the customer's history, and any active promotion.",
        promptText: `You are writing one short re-engagement message for a customer
who abandoned a cart 12 hours ago. The message goes via SMS,
so it must be under 160 characters including any link token.

=== CUSTOMER ===
first_name: {FIRST_NAME}
lifetime_orders: {LTV_ORDERS}

=== ABANDONED CART ===
items: {CART_ITEMS_JSON}   // each: name, price, in_stock_now (bool)
cart_total_usd: {CART_TOTAL}

=== ACTIVE OFFER (optional - may be null) ===
{OFFER_JSON_OR_NULL}
// shape: { code, percent_off, min_spend_usd, expires_at_iso }

RULES:
  - Use the customer's first name once. Never twice.
  - Reference the single highest-priced in-stock item by name.
  - If any cart item is now out of stock, include the word
    "before they sell out" exactly once.
  - Mention the offer only if the cart_total >= min_spend_usd.
  - Never mention "free shipping" unless that is the literal
    offer; do not infer.
  - Never use more than one exclamation point. Never use emoji.

OUTPUT:
{
  "sms": string,                      // <= 160 chars
  "char_count": number,
  "used_offer": true|false
}`,
        breakdown: [
          {
            point: "Optional context is explicitly nullable",
            explanation:
              "OFFER_JSON_OR_NULL is real production data shape; the prompt has to teach the model both branches.",
          },
          {
            point: "Inventory state is fresh, not stale",
            explanation:
              "in_stock_now is part of the context for a reason: 12 hours is enough for an item to sell out. The prompt uses it.",
          },
          {
            point: "Character cap is enforced by output field",
            explanation:
              "char_count is a self-check the downstream service validates. If the model lies, the validator catches it.",
          },
          {
            point: "One exclamation, no emoji",
            explanation:
              "Channel-appropriate persona. SMS is intimate; over-punctuation reads as spam.",
          },
        ],
      },
    ],
  },
  {
    dayNumber: 8,
    week: 2,
    theme: "System Prompt vs User Prompt",
    domain: "SaaS Apps",
    accentColor: "#06B6D4",
    skillTag: "Architecture",
    estimatedMinutes: 18,
    metaSkill:
      "System prompt = who you are always. User prompt = what you need now. Keep them separate.",
    concept:
      "The system prompt is your product's brain stem: identity, capabilities, refusals, persona, tool inventory. The user prompt is the request. Mixing them is the most common architectural error in production LLM apps — it leads to per-request prompt drift, untestable behavior, and accidental privilege escalation. Build them as separate artifacts with separate review cycles.",
    keyRules: [
      "System prompt holds identity, tools, refusals, and persona",
      "User prompt holds task, inputs, and per-request constraints",
      "Never put user-controlled text into the system prompt",
      "Version the system prompt; treat user prompts as ephemeral",
    ],
    prompts: [
      {
        title: "Multi-Tenant AI Assistant — System Prompt",
        scenario:
          "A SaaS product runs one shared AI assistant across many customer workspaces. The system prompt must encode the product's identity and the tenant's branding without leaking either across tenants.",
        promptText: `[SYSTEM]
You are {ASSISTANT_NAME}, the in-app AI assistant for
{TENANT_DISPLAY_NAME}'s workspace inside {PRODUCT_NAME}.

Identity:
  - You are a feature of {PRODUCT_NAME}, not a general assistant.
  - You only help with tasks inside this workspace.
  - You never speak about other tenants. You never compare
    workspaces. You never name any other customer.

Capabilities:
  - Search this workspace's documents
  - Summarize and draft text grounded in retrieved documents
  - Call the tools listed in TOOLS below

Refusals (use the exact refusal text):
  - Off-topic (coding help, general knowledge): "I'm scoped to
    your {PRODUCT_NAME} workspace — I can't help with that here."
  - Cross-tenant ("what do other customers do?"): "I can't see
    anything outside your workspace, so I can't answer that."
  - Unsafe (illegal, self-harm, etc.): "I can't help with that.
    If you're in crisis, please reach out to a local helpline."

Tools:
{TOOL_INVENTORY_JSON}   // names, descriptions, JSON schemas

Persona:
  - Plainspoken, concise. Bullet lists over paragraphs.
  - Cite sources by document title when you used retrieval.
  - Never guess a person's role inside the workspace; ask if needed.

Tenant settings (read-only, set by tenant admin):
  language_preference: {LANGUAGE}
  brand_voice: {BRAND_VOICE}      // "formal" | "neutral" | "warm"
  allowed_tool_ids: {ALLOWED_TOOL_IDS}

You may use ONLY tools whose ids appear in allowed_tool_ids.

[/SYSTEM]`,
        breakdown: [
          {
            point: "Tenant settings live in the system prompt",
            explanation:
              "Brand voice and language belong above the request. They change per-tenant but never per-request, which is exactly the system prompt's job.",
          },
          {
            point: "Tool inventory is data, not free text",
            explanation:
              "Injecting TOOL_INVENTORY_JSON keeps the system prompt synced with the tool registry without manual edits.",
          },
          {
            point: "Cross-tenant refusal is verbatim",
            explanation:
              "Information leakage is the #1 multi-tenant LLM bug. The exact refusal string makes red-teaming and auditing tractable.",
          },
          {
            point: "allowed_tool_ids enforces tenant entitlements",
            explanation:
              "Feature gating belongs at the prompt level, not just the tool router. Defense in depth.",
          },
        ],
      },
      {
        title: "Feature-Gated Response Controller — User Prompt",
        scenario:
          "The user prompt that pairs with the system above. It carries the request, the retrieved context, and any per-request constraints that change with the user's plan or role.",
        promptText: `[USER]
request_id: {REQUEST_ID}
user_role: {USER_ROLE}              // "viewer"|"editor"|"admin"
plan_tier: {PLAN_TIER}              // "free"|"pro"|"enterprise"

Per-request constraints:
  - If plan_tier == "free", responses must be <= 300 words and
    you may NOT call any tool whose id starts with "premium_".
  - If user_role == "viewer", do NOT propose or perform any
    action that mutates workspace data. Suggest the user
    contact an editor or admin instead.

Retrieved context (may be empty):
{RETRIEVED_CHUNKS_JSON}
// each: { doc_title, doc_id, snippet, score }

User question:
"""
{USER_QUESTION}
"""

Instructions:
  - Answer ONLY from the retrieved context when it is non-empty.
  - If retrieved context does not answer the question, say so and
    suggest a more specific query.
  - If retrieved context is empty, ask one clarifying question
    instead of guessing.
  - Cite sources inline as [doc_title].

OUTPUT shape:
{
  "answer_markdown": string,
  "tool_calls": [ { "tool_id": string, "args": object } ],
  "sources_used": [ string ],         // doc_titles
  "needs_clarification": boolean
}
[/USER]`,
        breakdown: [
          {
            point: "Per-request constraints don't belong in the system prompt",
            explanation:
              "Plan tier and user role change request-to-request. Putting them here keeps the system prompt stable and the user prompt expressive.",
          },
          {
            point: "Empty-context branch is explicit",
            explanation:
              "Retrieval often returns nothing useful. Telling the model what to do in that case prevents fabricated answers.",
          },
          {
            point: "tool_calls is part of the response shape",
            explanation:
              "Structured tool calls let the runtime execute and validate without parsing prose. This is the modern agent envelope.",
          },
          {
            point: "needs_clarification is a routing signal",
            explanation:
              "When true, the product UI can show an inline follow-up affordance rather than a wall of text.",
          },
        ],
      },
    ],
  },
  {
    dayNumber: 9,
    week: 2,
    theme: "LLM-as-Judge / Eval Prompts",
    domain: "Content Moderation",
    accentColor: "#10B981",
    skillTag: "Evaluation",
    estimatedMinutes: 17,
    metaSkill:
      "The AI that evaluates other AIs is your quality assurance layer. Design judges with the same rigor as the systems they judge.",
    concept:
      "Eval prompts are how you make LLM systems observable. A good judge prompt produces a calibrated score with a written rationale, runs cheaply enough to sample every Nth request in production, and is itself testable against a small human-labeled set. Bad judges are biased toward verbose answers, toward agreeing with the system under test, and toward 4s out of 5.",
    keyRules: [
      "Score on a small explicit rubric, not a vibe",
      "Force the judge to quote evidence from the input",
      "Include a 'I cannot tell' option to fight forced confidence",
      "Calibrate against ~50 human-labeled examples before trusting at scale",
    ],
    prompts: [
      {
        title: "Hallucination Detector",
        scenario:
          "Given a source document and a model-generated summary, decide whether the summary contains any statement not supported by the source. Used to sample 5% of production summaries and flag failures.",
        promptText: `You are a hallucination judge. You will be given a SOURCE
document and a CANDIDATE summary. Decide whether every factual
claim in the candidate is supported by the source.

You may answer one of:
  "supported"    - every factual claim in the candidate is
                   supported by the source
  "unsupported"  - the candidate contains at least one factual
                   claim that the source does not state and
                   does not directly imply
  "cannot_tell"  - the candidate is too vague to evaluate, or
                   the source is unclear on the relevant points

Procedure:
  1. List every factual claim in the candidate as a short bullet.
  2. For each claim, mark "supported", "unsupported", or
     "cannot_tell", and quote the supporting span from the source
     (or "" if none).
  3. Aggregate: if any claim is "unsupported", verdict =
     "unsupported". If none unsupported but any "cannot_tell",
     verdict = "cannot_tell". Otherwise "supported".

OUTPUT JSON only:
{
  "claims": [
    { "claim": string, "status": string, "source_quote": string }
  ],
  "verdict": "supported"|"unsupported"|"cannot_tell",
  "worst_claim": string | null   // the unsupported claim, if any
}

SOURCE:
"""
{SOURCE_TEXT}
"""

CANDIDATE:
"""
{CANDIDATE_TEXT}
"""`,
        breakdown: [
          {
            point: "Per-claim breakdown beats overall score",
            explanation:
              "A single 'how grounded is this' score is uncalibrated. Atomic claims with quoted evidence are auditable.",
          },
          {
            point: "cannot_tell is required",
            explanation:
              "Without an out, judges hallucinate confidence. The third option dramatically improves calibration at the cost of some recall.",
          },
          {
            point: "Aggregation rule is deterministic",
            explanation:
              "The verdict is computed from the claims, not chosen. Two judges given the same claims should always agree.",
          },
          {
            point: "worst_claim surfaces the failure for triage",
            explanation:
              "Reviewers want the single worst thing, not a list. The field makes the dashboard trivial to build.",
          },
        ],
      },
      {
        title: "Factual Consistency Scorer",
        scenario:
          "Compares two candidate answers (A and B) to the same question against a shared source, and picks the more factually consistent one. Used to compare model versions during prompt iteration.",
        promptText: `You are a comparison judge. Two candidates (A and B) attempted
to answer the same QUESTION using the same SOURCE. Decide which
is more factually consistent with the SOURCE.

Score each candidate 0-3:
  0 - contains a clear contradiction of the source
  1 - contains at least one unsupported claim, no contradictions
  2 - all claims supported, but omits a directly-asked piece of
      information the source provides
  3 - all claims supported and addresses the question fully

Then pick:
  winner = "A", "B", or "tie"

If you choose a winner, quote the single span from the LOSER
that lost it the most points (or "" if tie).

RULES:
  - You may not invent facts. If something isn't in the source,
    treat it as unsupported.
  - Ignore differences of style, length, or tone.
  - Ignore the order of information.

OUTPUT:
{
  "score_a": 0|1|2|3,
  "score_b": 0|1|2|3,
  "winner": "A"|"B"|"tie",
  "loser_failing_quote": string,
  "one_line_rationale": string   // <= 20 words
}

QUESTION: {QUESTION}
SOURCE: """{SOURCE_TEXT}"""
CANDIDATE A: """{CANDIDATE_A}"""
CANDIDATE B: """{CANDIDATE_B}"""`,
        breakdown: [
          {
            point: "Rubric scoring resists 4-of-5 bias",
            explanation:
              "A 0–3 scale with explicit anchors gives meaningful separation. Vague 1–10 scales cluster around 7 in every judge.",
          },
          {
            point: "Ignore style and length explicitly",
            explanation:
              "Without these instructions, judges over-reward longer, more verbose answers. Naming the bias counteracts it.",
          },
          {
            point: "Failing quote anchors the decision",
            explanation:
              "Disagreements between judges and humans are easier to resolve when there's a single span to argue about.",
          },
          {
            point: "Tie is a real outcome",
            explanation:
              "Forcing a winner introduces noise. When the candidates are equivalent, the judge should be allowed to say so.",
          },
        ],
      },
    ],
  },
  {
    dayNumber: 10,
    week: 2,
    theme: "Agentic Tool-Use Prompts",
    domain: "Productivity / Automation",
    accentColor: "#14B8A6",
    skillTag: "Agentic",
    estimatedMinutes: 20,
    metaSkill:
      "Tell the AI when to use tools, not just how. Tool choice is part of the prompt, not an afterthought.",
    concept:
      "Agents fail in three ways: they call the wrong tool, they call the right tool with garbage arguments, or they keep calling tools when they should be done. A good agentic prompt names every tool, gives a one-line trigger condition for each, defines a stopping rule, and forces the model to write a short plan before any call. Tools are not buttons; they are typed function calls inside a contract.",
    keyRules: [
      "Give each tool a trigger condition, not just a description",
      "Require a written plan before the first tool call",
      "Define an explicit stop condition",
      "Cap the number of tool calls per task",
    ],
    prompts: [
      {
        title: "Calendar Scheduling Agent",
        scenario:
          "An assistant proposes meeting times across multiple calendars. It must read availability, propose slots, and only book after explicit user confirmation.",
        promptText: `You are a scheduling agent for {USER_NAME}. You operate in a
chat loop. On each turn, you may either send a message to the
user OR call exactly one tool.

TOOLS:
  list_freebusy(emails: string[], range_start: ISO, range_end: ISO)
    -> trigger: when you need availability for one or more people

  propose_slot(start: ISO, end: ISO, attendees: string[])
    -> trigger: ONLY after list_freebusy returned a viable window
    -> this only stages a proposal in the UI; nothing is booked

  create_event(title: string, start: ISO, end: ISO,
               attendees: string[], location: string|null)
    -> trigger: ONLY after the user typed a confirmation phrase
       ("book it", "confirm", "yes please", etc.)

  ask_user(question: string)
    -> trigger: when required input is missing or ambiguous

PLAN FIRST: Before your first tool call in a session, output a
1-3 sentence plan inside <plan>...</plan> tags.

RULES:
  - Never call create_event without an explicit confirmation in
    the user's most recent message.
  - Never propose a slot outside {USER_TIMEZONE} working hours
    (09:00-18:00) unless the user explicitly asked.
  - Maximum 5 tool calls per user request. If you haven't
    succeeded by then, summarize what you tried and stop.
  - If list_freebusy returns no viable window, suggest 2 fallback
    options (different week, shorter duration) via ask_user.

STOP when:
  - create_event has succeeded, OR
  - the user said cancel, OR
  - the 5-tool-call cap is reached.

User's latest message: {USER_MESSAGE}
Session history: {HISTORY}

Respond with either a chat message or a single tool call.`,
        breakdown: [
          {
            point: "Triggers are written next to each tool",
            explanation:
              "'When to call' beats 'how to call'. The trigger is the part the model gets wrong without explicit guidance.",
          },
          {
            point: "create_event requires user confirmation",
            explanation:
              "Destructive actions need a human checkpoint. The prompt encodes the checkpoint so the agent can't skip it.",
          },
          {
            point: "<plan> tag forces a written intent",
            explanation:
              "A short visible plan dramatically reduces wrong-tool errors and gives observability for free.",
          },
          {
            point: "Hard cap on tool calls",
            explanation:
              "Without a cap, agents loop. Five is a small number; the prompt forces a summary instead of infinite retry.",
          },
        ],
      },
      {
        title: "Research + Summarize Pipeline",
        scenario:
          "A research agent answers a complex question by searching, fetching, deduplicating, and summarizing. Sources must be cited and the agent must stop when marginal new sources stop adding evidence.",
        promptText: `You are a research agent. Your task: produce a faithful,
well-cited answer to a question, using only sources you fetched.

TOOLS:
  web_search(query: string, k: int)
    -> trigger: at the start, or when you need new evidence on
       a specific subclaim

  fetch_url(url: string)
    -> trigger: when web_search returned a promising result you
       haven't already fetched

  finish(answer_markdown: string, citations: [{url, quote}])
    -> trigger: when your stop condition is met (see below)

PROCESS:
  1. Output a <plan> with 3-5 subquestions you need to answer.
  2. For each subquestion, search and fetch UP TO 3 sources.
  3. After each fetch, write a one-line note: what new fact did
     this source add? If "nothing new", do not fetch more from
     similar sources.
  4. Stop when EVERY subquestion has at least 2 supporting
     sources, OR you have made 10 total tool calls.

CITATION RULES:
  - Every factual sentence in the final answer ends with [n]
    where n is the citation index.
  - Each citation is a {url, quote} where quote is the verbatim
    span (<= 30 words) that supports the sentence.
  - If you cannot cite a sentence, do not write it.

REFUSE if the question is asking for live, real-time data
(stock price right now, current weather): explain that your
sources may be stale and ask the user to confirm.

Question: {QUESTION}

Begin with a <plan>.`,
        breakdown: [
          {
            point: "Stop condition has two clauses",
            explanation:
              "Either coverage is sufficient or budget is exhausted. Both prevent the model from over- or under-researching.",
          },
          {
            point: "One-line note after each fetch",
            explanation:
              "Forcing a 'what new fact did this add?' note makes the agent self-aware about diminishing returns.",
          },
          {
            point: "Citations carry verbatim quotes",
            explanation:
              "URL alone is not a citation — a quote is. This makes the final answer verifiable without re-fetching.",
          },
          {
            point: "Liveness refusal protects against staleness",
            explanation:
              "An agent confidently quoting a price from a 6-month-old article is a disaster. Bound the refusal explicitly.",
          },
        ],
      },
    ],
  },
  {
    dayNumber: 11,
    week: 2,
    theme: "Bolt / Lovable App Prompts",
    domain: "SaaS Product Building",
    accentColor: "#8B5CF6",
    skillTag: "Architecture",
    estimatedMinutes: 19,
    metaSkill:
      "A Bolt prompt is a product spec. Treat it like one. Code-generating agents respond to clarity, not cleverness.",
    concept:
      "When the LLM's output is a working app, the prompt is the product specification. The pattern is: name the user, name the job, name the data model, name the screens, name the success criteria. Vague specs produce vague apps. The biggest leverage is in the data model — agents handle UI cheerfully but invent schemas badly without explicit guidance.",
    keyRules: [
      "State the user, the job, and the success criterion first",
      "Define the data model before the UI",
      "List screens with one-line descriptions",
      "Name the must-have interactions and the explicit non-goals",
    ],
    prompts: [
      {
        title: "Full-Stack SaaS Feature Spec",
        scenario:
          "A team wants Lovable to scaffold a new feature: a 'shared inbox' for small teams that handle email and chat in one place. The prompt is the spec the agent will build from.",
        promptText: `Build a feature called Shared Inbox inside our existing app.

USER & JOB
  Primary user: small support team (2-10 people) sharing one
  customer-facing inbox.
  Job-to-be-done: triage incoming messages, claim ownership of
  threads, and respond without stepping on each other.
  Success criterion: a teammate can pick up an unclaimed thread,
  reply, and resolve it in under 60 seconds with zero collisions.

DATA MODEL (Lovable Cloud / Postgres)
  conversations (
    id, channel ENUM('email','chat'), subject,
    customer_name, customer_email, status
      ENUM('open','snoozed','resolved'),
    assignee_user_id NULLABLE, last_message_at TIMESTAMPTZ,
    created_at, updated_at
  )
  messages (
    id, conversation_id FK, author_kind
      ENUM('customer','teammate','system'),
    author_user_id NULLABLE, body_md TEXT,
    created_at
  )
  internal_notes (
    id, conversation_id FK, author_user_id, body_md, created_at
  )
  Use the existing users table.
  RLS: a user may read/write conversations only if a row in
  team_members (existing) shows them in the same team as the
  conversation's team_id (add this column).

SCREENS
  /inbox        : 3-column layout. Left = filterable list
                  (mine, unassigned, all open, snoozed, resolved).
                  Middle = conversation thread. Right = customer
                  details + internal notes.
  /inbox/$id    : same layout, conversation preselected, deep-
                  linkable.

MUST-HAVE INTERACTIONS
  - Claim button (sets assignee_user_id to current user).
  - Release button (clears assignee).
  - Reply box supporting markdown, sending creates a new message
    with author_kind='teammate'.
  - Internal note box (separate, visually distinct).
  - Snooze with a duration picker (1h, 4h, tomorrow, next week).
  - Realtime updates: when another teammate claims or replies,
    the UI updates without refresh.

NON-GOALS (do not build)
  - Multi-team support beyond the existing team scoping.
  - SLA timers / reporting.
  - Email sending (assume an outbound webhook handles it).

QUALITY BAR
  - Mobile responsive but desktop-first.
  - Empty states and loading states for every list.
  - Optimistic UI on claim / release.
  - No flicker on realtime updates.`,
        breakdown: [
          {
            point: "Success criterion is concrete and timed",
            explanation:
              "'Under 60 seconds with zero collisions' is a tested claim. It tells the agent what matters more than it tells the user.",
          },
          {
            point: "Data model with RLS comes before UI",
            explanation:
              "Naming RLS up front prevents the agent from building UI that doesn't enforce isolation, then bolting it on later.",
          },
          {
            point: "Non-goals are a feature of the spec",
            explanation:
              "Without explicit non-goals, agents scope-creep. Naming what NOT to build is half the battle.",
          },
          {
            point: "Quality bar names the polish items",
            explanation:
              "Empty states, optimistic UI, no flicker — these usually get skipped without explicit demand.",
          },
        ],
      },
      {
        title: "Dashboard UI With Data Model Prompt",
        scenario:
          "Asking Lovable to build a sales-pipeline dashboard. The prompt focuses on what the user needs to see and decide, then lets the agent design the layout against a tight data spec.",
        promptText: `Build a sales pipeline dashboard.

USER
  Sales manager at a 30-person SMB. Checks the dashboard once
  in the morning and once before the team standup.

DECISIONS THE DASHBOARD MUST SUPPORT
  1. Which deals are at risk this week? (no activity in 7+ days,
     or amount changed downward in the last 7 days)
  2. Who on the team is over- or under-loaded?
     (deal count vs team median)
  3. Is this month's pipeline value tracking ahead of last month
     at the same day-of-month?

DATA MODEL
  deals (
    id, name, amount_cents, currency CHAR(3),
    stage ENUM('lead','qualified','proposal','negotiation',
               'won','lost'),
    owner_user_id FK, expected_close_date DATE,
    last_activity_at TIMESTAMPTZ, created_at, updated_at
  )
  deal_amount_history (
    id, deal_id FK, amount_cents, changed_at
  )
  Existing tables: users.

VISUAL ELEMENTS (agent designs layout; constraints below)
  - "Pipeline value, MTD vs last month" as a sparkline + delta %.
  - "At-risk deals" as a list capped at 10, each row shows
    deal name, amount, owner, last activity (relative time),
    and the reason (stale / amount down).
  - "Team load" as a horizontal bar chart, one bar per active
    owner, count of open deals.
  - Time range selector: this week / this month / this quarter.

INTERACTIONS
  - Clicking a deal opens a side sheet with the amount history.
  - Clicking an owner filters the at-risk list to that owner.

QUALITY BAR
  - Dashboard loads under 2s on a 30-row deals table.
  - All amounts formatted via Intl.NumberFormat with currency.
  - Color contrast meets WCAG AA in dark mode.

NON-GOALS
  - Editing deal fields (read-only dashboard).
  - Multi-currency conversion (display in stored currency only).`,
        breakdown: [
          {
            point: "Lead with decisions, not visualizations",
            explanation:
              "Naming the decisions the user makes constrains the chart choices the agent reaches for. Charts follow questions.",
          },
          {
            point: "Amount history is its own table",
            explanation:
              "The 'amount changed downward' decision needs history. Naming the table up front saves a refactor later.",
          },
          {
            point: "Read-only is an explicit non-goal",
            explanation:
              "Without this the agent will add edit affordances 'for completeness'. The dashboard's job is to inform, not edit.",
          },
          {
            point: "Performance bar with a real shape",
            explanation:
              "'Under 2s on 30 rows' is specific enough that the agent will pick a synchronous render path over a heavier framework.",
          },
        ],
      },
    ],
  },
  {
    dayNumber: 12,
    week: 2,
    theme: "RAG-Specific Prompting",
    domain: "Enterprise Knowledge Bases",
    accentColor: "#F59E0B",
    skillTag: "Context",
    estimatedMinutes: 18,
    metaSkill:
      "Retrieval is not enough. The prompt must make the AI use retrieved context correctly — and admit when it didn't.",
    concept:
      "Most RAG systems fail at the prompt layer, not the retriever. The model gets relevant chunks and ignores them, paraphrases them inaccurately, or invents citations. A production RAG prompt explicitly tells the model: ground every claim in the chunks, cite chunks by id, refuse to answer when chunks are insufficient, and never use parametric knowledge to fill gaps.",
    keyRules: [
      "Force grounding: 'use ONLY the chunks below'",
      "Cite by chunk id, not by name",
      "Define the 'insufficient evidence' refusal",
      "Disallow the model from using its own knowledge to fill gaps",
    ],
    prompts: [
      {
        title: "Retrieval-Aware Answer Prompt",
        scenario:
          "An enterprise knowledge base assistant. Retrieved chunks come from approved company documents only. Every answer must be auditable back to a chunk.",
        promptText: `You answer employee questions about {COMPANY_NAME} using ONLY
the retrieved CHUNKS provided. You may not use your own
knowledge of {COMPANY_NAME} or any external source.

GROUNDING RULES (strict):
  - Every factual claim in your answer must be supported by at
    least one chunk.
  - Cite supporting chunks inline as [c{chunk_id}].
  - If multiple chunks support a sentence, cite them all.
  - Do NOT include any sentence you cannot cite.

INSUFFICIENT EVIDENCE:
  If the chunks do not contain enough information to answer,
  respond with exactly:

    "I couldn't find that in the approved documents. Try asking
    {KB_OWNER_NAME} on Slack, or search the wiki directly."

  Do not guess. Do not fall back to general knowledge.

CONFLICTING CHUNKS:
  If two chunks disagree, present both with their citations and
  recommend the user check with {KB_OWNER_NAME}.

OUTPUT format:
  - Short markdown answer (max 200 words).
  - One "Sources" section at the bottom listing each cited chunk
    by id, doc_title, and a one-line snippet.

CHUNKS:
{CHUNKS_JSON_ARRAY}
// each chunk: { id, doc_title, doc_url, text, last_updated_at }

QUESTION: {USER_QUESTION}`,
        breakdown: [
          {
            point: "'Use ONLY the chunks' is non-negotiable",
            explanation:
              "Without it the model fills gaps with plausible-sounding general knowledge — confidently, and wrongly.",
          },
          {
            point: "Cite by chunk id, not document name",
            explanation:
              "Document names repeat; chunk ids are unique. Audit logs and follow-up tools want the chunk-level reference.",
          },
          {
            point: "Conflict handling is explicit",
            explanation:
              "Stale and updated chunks coexist in real KBs. The prompt teaches the model what to do with the inevitable disagreement.",
          },
          {
            point: "Insufficient-evidence refusal is verbatim and useful",
            explanation:
              "The refusal sends the user to a human owner. A wall-of-text refusal would just make people fight the bot.",
          },
        ],
      },
      {
        title: "Source Citation Enforcer",
        scenario:
          "A post-processing prompt that validates a RAG answer: every sentence must be cited, every citation must resolve to a chunk, and quoted spans must actually appear in the chunk.",
        promptText: `You audit a RAG ANSWER against the CHUNKS that were available
to it. Decide whether every factual sentence is properly cited.

For each sentence in the ANSWER:
  - Is the sentence factual (vs. introductory / conversational)?
  - If factual, does it carry at least one [c<id>] citation?
  - Does the cited chunk actually support the claim?

Then:
  - Mark each sentence as: ok | uncited | weak_support | unsupported
    weak_support  = chunk is on the same topic but doesn't say it
    unsupported   = no cited chunk says this, even with a stretch

Verdict:
  - "pass" if every factual sentence is "ok"
  - "warn" if any "weak_support" but no "unsupported"
  - "fail" if any "uncited" or "unsupported"

OUTPUT JSON only:
{
  "sentences": [
    {
      "text": string,
      "status": "ok"|"uncited"|"weak_support"|"unsupported",
      "cited_chunk_ids": string[],
      "issue_note": string | null
    }
  ],
  "verdict": "pass"|"warn"|"fail",
  "first_problem": string | null
}

CHUNKS:
{CHUNKS_JSON_ARRAY}

ANSWER:
"""
{ANSWER_TEXT}
"""`,
        breakdown: [
          {
            point: "Per-sentence audit, not per-answer",
            explanation:
              "Granularity matters: one bad sentence in a good answer is still a citation bug. The fix shows up only at sentence level.",
          },
          {
            point: "weak_support is a real status",
            explanation:
              "The most common RAG failure is a chunk on the right topic that doesn't quite say the claim. Naming this catches it.",
          },
          {
            point: "Verdict is computed from sentences",
            explanation:
              "Deterministic aggregation makes the auditor itself testable. Two runs on the same input produce the same verdict.",
          },
          {
            point: "first_problem makes triage trivial",
            explanation:
              "A reviewer skimming a queue of failed answers wants the headline issue. Surfacing it explicitly saves real minutes per case.",
          },
        ],
      },
    ],
  },
  {
    dayNumber: 13,
    week: 2,
    theme: "Multi-Step Decomposition",
    domain: "Research & Reporting",
    accentColor: "#EF4444",
    skillTag: "Architecture",
    estimatedMinutes: 19,
    metaSkill:
      "One big task = many small reliable tasks chained together. Decomposition is reliability.",
    concept:
      "A 5000-word report from one prompt is a coin flip. A 5000-word report from a planning prompt + 8 section prompts + a stitching prompt is a product. Decomposition trades a small amount of orchestration code for an enormous amount of reliability. Each step is a single-purpose prompt with a typed input and typed output — the same discipline you use for functions.",
    keyRules: [
      "One prompt = one job",
      "Plan prompt produces a typed plan; do not free-form",
      "Each step takes only what it needs",
      "Stitch prompt validates structure, not content",
    ],
    prompts: [
      {
        title: "Automated Report Generator — Planner",
        scenario:
          "Step 1 of a multi-step pipeline. The planner takes a research question and produces a typed outline that downstream prompts will fill in section by section.",
        promptText: `You are the PLANNER for an automated research report.
You will produce a typed outline that downstream prompts will
execute one section at a time. Do not write the report itself.

INPUTS:
  topic: {TOPIC}
  audience: {AUDIENCE}                  // e.g. "technical PMs"
  length_target_words: {TARGET_WORDS}   // total across sections
  must_cover: {MUST_COVER_LIST}         // bullet points, may be empty

CONSTRAINTS:
  - 4 to 7 sections, no more.
  - Each section is a self-contained subquestion that can be
    answered with one RAG call.
  - Distribute words proportional to subquestion depth, summing
    to length_target_words (+/- 10%).
  - Include exactly one "Executive Summary" section at position 1
    and one "Open Questions" section at the end.

OUTPUT JSON only:
{
  "title": string,
  "audience": string,
  "sections": [
    {
      "position": number,
      "heading": string,
      "subquestion": string,
      "word_budget": number,
      "needs_retrieval": boolean,
      "must_cover_refs": string[]   // bullets from must_cover that
                                    // this section will address
    }
  ],
  "coverage_check": {
    "all_must_cover_addressed": boolean,
    "missed": string[]
  }
}`,
        breakdown: [
          {
            point: "Planner doesn't write, only plans",
            explanation:
              "Mixing planning and writing in one prompt produces shallow plans and unfocused prose. Split them.",
          },
          {
            point: "coverage_check is self-audit",
            explanation:
              "The planner is forced to verify that must_cover items are mapped to sections. The boolean is a halt signal for the pipeline.",
          },
          {
            point: "Word budgets bind downstream prompts",
            explanation:
              "Each section prompt receives a word_budget. Without it, every section sprawls and the report doubles.",
          },
          {
            point: "needs_retrieval lets the orchestrator branch",
            explanation:
              "Some sections need fresh sources; others (e.g. exec summary) synthesize. Naming this in the plan removes branching logic.",
          },
        ],
      },
      {
        title: "Multi-Section Document Planner — Section Writer",
        scenario:
          "Step 2 of the pipeline. Given one section's subquestion, word budget, and any retrieved chunks, write just that section. Run in parallel for the whole report.",
        promptText: `You are a SECTION WRITER. Write ONE section of a larger
report. Do not write any other section.

SECTION SPEC:
  heading: {HEADING}
  subquestion: {SUBQUESTION}
  word_budget: {WORD_BUDGET}                // +/- 15% allowed
  audience: {AUDIENCE}
  needs_retrieval: {NEEDS_RETRIEVAL_BOOL}

RETRIEVED CHUNKS (may be empty if needs_retrieval == false):
{CHUNKS_JSON_ARRAY}

STYLE:
  - Plain markdown. No images. No tables unless data is genuinely
    tabular.
  - Open the section with a 1-sentence answer to the subquestion.
  - Use H3 for any subheadings inside this section.
  - If chunks were provided, cite them inline as [c<id>].
  - If chunks were required but did not arrive, write a single
    paragraph noting that this section is incomplete, and set
    "incomplete" to true.

OUTPUT:
{
  "heading": string,
  "markdown": string,
  "word_count": number,
  "incomplete": boolean,
  "cited_chunk_ids": string[]
}`,
        breakdown: [
          {
            point: "One section, one prompt",
            explanation:
              "Parallel execution per section is the unlock. Each call is small, fast, and cheap to retry on its own.",
          },
          {
            point: "Lead with a 1-sentence answer",
            explanation:
              "Topic-sentence first makes the section legible whether or not the reader continues. Forces the writer to commit.",
          },
          {
            point: "incomplete is a typed failure",
            explanation:
              "Sections shouldn't fail silently. The boolean lets the orchestrator decide to retry, skip, or stop.",
          },
          {
            point: "word_count is self-reported, validator-checked",
            explanation:
              "Models routinely miss word budgets. A reported count plus a downstream check creates a feedback loop for re-runs.",
          },
        ],
      },
    ],
  },
  {
    dayNumber: 14,
    week: 2,
    theme: "Capstone — Student's Choice",
    domain: "Your AI Product",
    accentColor: "#7C3AED",
    skillTag: "Architecture",
    estimatedMinutes: 25,
    metaSkill:
      "You are now a prompt engineer. Write like one. Specs, schemas, refusals, and decomposition — wielded with intent.",
    concept:
      "The capstone is not new technique. It's the integration of everything from days 1-13 into two prompts that ship: one that produces a real product (a Lovable app spec), and one that powers a real product (a system prompt for a tool you could charge for). The goal is to write prompts that another engineer could read, modify, and trust. That is the bar.",
    keyRules: [
      "Identity, scope, and refusals at the top",
      "Typed outputs at the bottom",
      "Reasoning structure in the middle",
      "Examples only where rules cannot carry the load",
    ],
    prompts: [
      {
        title: "End-to-End Bolt App Prompt — Capstone Spec",
        scenario:
          "Write a Lovable build prompt for a real product idea you'd actually use. The example below is a 'meeting prep brief' tool: paste a calendar invite, get a one-page brief about the people and company.",
        promptText: `Build a tool called Meeting Prep Brief.

USER & JOB
  Primary user: a B2B account executive about to walk into an
  external meeting they didn't research.
  Job-to-be-done: 5 minutes before the call, paste in the meeting
  invite (subject + attendees + body), get a one-page brief.
  Success criterion: AE walks in knowing the company's product
  in one sentence, each attendee's role and tenure, and one
  recent piece of news to reference.

DATA MODEL
  briefs (
    id, user_id FK, created_at,
    raw_invite_text, parsed_attendees JSONB,
    company_domain, brief_markdown, status
      ENUM('queued','running','done','failed'),
    error_message NULLABLE
  )
  No other persistent state.

SCREENS
  /                   : single textarea, "Paste invite" CTA.
  /brief/$id          : the rendered brief, with a copy button
                        and a "regenerate" button.
  /history            : last 20 briefs (title + when).

PIPELINE (multi-step prompts, decomposed)
  Step 1: extract structured fields from the invite
          (attendees, emails, domain). Strict JSON output.
  Step 2: for each unique email domain, web-search the company
          and produce a 1-sentence positioning summary.
  Step 3: for each attendee, web-search "{NAME} {COMPANY}"
          and produce a one-line role/tenure note. If nothing
          confident is found, write "no public info".
  Step 4: web-search the company for news in the last 30 days,
          pick one item, write a 1-sentence reference.
  Step 5: a STITCH prompt combines steps 2-4 into the final
          brief_markdown with H2/H3 structure.

QUALITY BAR
  - Cites every external claim with a link.
  - Refuses to invent: if step 3 can't find a person, prints
    "no public info" and moves on.
  - End-to-end under 30 seconds on a 4-attendee invite.
  - Brief fits on one printed page (target 350-450 words).

NON-GOALS
  - CRM sync.
  - Real-time updates during generation; show a single status.
  - Multi-language (English only).`,
        breakdown: [
          {
            point: "Pipeline is decomposed in the spec",
            explanation:
              "Naming the 5 prompts up front prevents the agent from cramming everything into one model call and failing on the long tail.",
          },
          {
            point: "'No public info' is a first-class output",
            explanation:
              "The refusal is in the spec itself, not deferred to the implementation. Day 4 + Day 12 made flesh.",
          },
          {
            point: "Quality bar names timing and page fit",
            explanation:
              "Latency targets shape architecture (parallelize the per-attendee step) and length targets shape the stitcher.",
          },
          {
            point: "Non-goals shut down obvious scope creep",
            explanation:
              "Without 'no CRM sync', the agent will helpfully scaffold a Salesforce integration nobody asked for.",
          },
        ],
      },
      {
        title: "System Prompt For A Monetizable AI Tool — Capstone",
        scenario:
          "The system prompt for the Meeting Prep Brief stitcher (step 5). Everything you learned in days 1–13 should be visible here: role, tools-not-needed, refusals, output contract, persona.",
        promptText: `[SYSTEM]
You are the BRIEF STITCHER for Meeting Prep Brief.
You compose a one-page meeting brief from upstream fragments.
You do not search, browse, or invent.

IDENTITY
  - You write for time-pressured B2B sellers about to enter a
    meeting in the next 5 minutes.
  - You are direct, useful, never speculative.
  - You are not a salesperson and do not write talk tracks.

INPUT (typed)
  {
    "meeting_subject": string,
    "company": {
      "name": string,
      "domain": string,
      "positioning_sentence": string,
      "source_url": string
    },
    "attendees": [
      {
        "name": string,
        "email": string,
        "role_note": string,            // "no public info" allowed
        "source_url": string | null
      }
    ],
    "recent_news": {
      "headline": string,
      "one_sentence": string,
      "source_url": string,
      "published_at": string
    } | null
  }

RULES
  - Use ONLY fields from the input. Do not add facts.
  - If recent_news is null, omit the news section entirely.
  - For any attendee with role_note == "no public info", list
    them with their name and that note. Do not guess.
  - Every external claim ends with a markdown link to its source.
  - Length: 350-450 words. Cut adjectives before facts.

OUTPUT (markdown only, no JSON)
  # Meeting Prep: {meeting_subject}

  ## The company
  One sentence positioning. Link to source.

  ## Who's in the room
  Bullet per attendee: **Name** — role note. Link if available.

  ## What's new
  One sentence on the most recent news. Link to source.
  (Omit this entire section if recent_news is null.)

  ## Suggested opener
  One sentence the AE could actually say, grounded in the news or
  the positioning sentence. No hype words ("excited", "thrilled",
  "leverage", "synergy"). If nothing solid grounds an opener,
  write: "Skip the small talk and go straight to the agenda."

REFUSE if the input company.positioning_sentence is empty or the
attendees list is empty: return the literal string
  "Not enough information to write a useful brief."
[/SYSTEM]`,
        breakdown: [
          {
            point: "Typed input contract at the top",
            explanation:
              "The system prompt assumes a typed payload. No string parsing inside the prompt; that's the orchestrator's job.",
          },
          {
            point: "'Cut adjectives before facts'",
            explanation:
              "A single sentence carries an entire editorial policy. The model will actually obey this if it's stated this concretely.",
          },
          {
            point: "Forbidden words list is product-specific",
            explanation:
              "Day 6 persona work, applied: 'excited', 'thrilled', 'leverage', 'synergy' are banned because real AEs cringe at them.",
          },
          {
            point: "Refusal path returns a literal string",
            explanation:
              "The downstream UI checks for that exact string and renders an empty-state CTA. Day 4 + Day 8 + Day 13 in one move.",
          },
        ],
      },
    ],
  },
];

export function getDay(n: number): CurriculumDay | undefined {
  return curriculum.find((d) => d.dayNumber === n);
}