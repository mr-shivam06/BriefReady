# BriefReady

**From vague client message to reviewable project brief.**

BriefReady is a web app that turns a client request (from chat, email or a freelance platform) into a structured draft. It separates what the client **confirmed**, what is **unclear** and what is **missing**, and shows the client's own words as evidence.

Vague requests lead to guesswork, rework and disagreement about scope. BriefReady helps freelancers, developers and project teams find open questions before work starts. It drafts and asks; it does not decide what the client wants. Review every result before you share it.

> **Status:** work-in-progress MVP. See [Known limitations](#known-limitations).

## Contents

[Features](#features) · [Tech stack](#technology-stack) · [Demo](#project-demonstration) · [Quick start](#installation-and-quick-start) · [AI mode](#ai-configuration) · [Configuration](#environment-configuration) · [How it works](#how-briefready-works) · [API](#api-documentation) · [Structure](#project-structure) · [Testing](#testing) · [Privacy](#privacy-and-security) · [Limitations](#known-limitations)

## Features

| Feature | What it does |
|---|---|
| Three-way review | Labels requirements Confirmed or Unclear, and lists Missing decisions |
| Quote validation | Checks that each quote is in the request and applies rules to see whether it supports the item |
| Vague-term detection | Flags "modern", "simple", "user-friendly", "quickly", "ASAP", "urgent", "nice" and "clean" |
| Missing decisions | Rules preview checks for a deadline, payment provider (when payment is mentioned), content owner and acceptance criteria. In AI mode the model proposes them |
| Editable brief | Draft objective, deliverables, pages, features, deadline and content owner |
| Checklist and questions | Tick, edit, add and delete items. Questions start sorted by priority |
| Copy | Copy the brief, checklist, questions or everything |
| Two analysis modes | Rules preview (default, no key) or AI analysis |
| Help panel | Fixed answers about using the app. It does not call an AI service |
| No database | Requests and results are not saved by the server |

## Technology stack

- **Server:** Node.js, using built-in modules and `fetch`
- **Frontend:** HTML, CSS and vanilla JavaScript, with SVG and canvas graphics
- **Fonts:** DM Sans from Google Fonts
- **AI (optional):** Anthropic Messages API, or Groq's chat completions API
- **Tests:** Node's built-in test runner

There are no third-party packages to install.

## Project demonstration

> **Screenshots coming soon.** *(Placeholder: add images here.)*
>
> Suggested shots:
> 1. The main screen with a client request pasted in
> 2. The analysis results with Confirmed, Unclear and Missing items
> 3. The draft brief and the questions to send

## Installation and quick start

**Requirement:** Node.js 18 or newer. Check with `node --version`, or download it from [nodejs.org](https://nodejs.org).

```bash
git clone https://github.com/mr-shivam06/BriefReady.git
cd BriefReady
node BriefReady_Server.js
```

No `npm install` is needed. You should see:

```text
BriefReady is running at http://localhost:8080
Analysis: rules preview (no AI key set)
```

Open <http://localhost:8080>, click **Load example**, then **Analyse request**. Press **Ctrl+C** to stop the server.

Open the app through the server, not by double-clicking the HTML file.

If port 8080 is busy, set another one:

```powershell
# PowerShell
$env:PORT="8090"; node BriefReady_Server.js
```

```bat
:: Command Prompt
set PORT=8090
node BriefReady_Server.js
```

```bash
# Linux or macOS
PORT=8090 node BriefReady_Server.js
```

## AI configuration

To use Claude, create a key at [console.anthropic.com](https://console.anthropic.com) and start the server with these variables.

**PowerShell**

```powershell
$env:LLM_PROVIDER="anthropic"
$env:LLM_API_KEY="your-key-here"
$env:LLM_MODEL="claude-haiku-5-5"
node BriefReady_Server.js
```

**Command Prompt**

```bat
set LLM_PROVIDER=anthropic
set LLM_API_KEY=your-key-here
set LLM_MODEL=claude-haiku-5-5
node BriefReady_Server.js
```

**Linux or macOS**

```bash
export LLM_PROVIDER=anthropic
export LLM_API_KEY=your-key-here
export LLM_MODEL=claude-haiku-5-5
node BriefReady_Server.js
```

`LLM_MODEL` can be any model your account can use.

**Groq** is also supported: set `LLM_PROVIDER=groq` and your Groq key in `LLM_API_KEY`. The default model is `openai/gpt-oss-120b`. Do not set a Claude model name in `LLM_MODEL` when using Groq.

**Using a `.env` file:** the server also reads `.env` from its own folder. Variables already set in the terminal take priority. Write one `KEY=value` per line, without quotes or trailing comments.

```text
LLM_PROVIDER=anthropic
LLM_API_KEY=your-key-here
```

**Keep your key secret.** `.env` is listed in `.gitignore`. Never put a key in the HTML, JavaScript or a commit. If a key is exposed, revoke it and create a new one.

## Environment configuration

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `8080` | Server port (1024 to 65535) |
| `LLM_PROVIDER` | `rules-preview` | `rules-preview`, `anthropic` or `groq` |
| `LLM_API_KEY` | (none) | Required for `anthropic` and `groq` |
| `LLM_MODEL` | `claude-haiku-5-5`, or `openai/gpt-oss-120b` for Groq | Model name |
| `LLM_BASE_URL` | `https://api.anthropic.com` | Anthropic API address. Not used by Groq |
| `LLM_TIMEOUT_MS` | `30000` | Time limit for each AI stage (5000 to 60000) |
| `MAX_INPUT_CHARS` | `5000` | Maximum request length (500 to 10000). The web page is fixed at 5,000 |
| `RATE_LIMIT_PER_MIN` | `10` | Analyses per client IP per minute (1 to 100) |
| `EVIDENCE_MIN_SIMILARITY` | `0.85` | Fuzzy quote matching threshold (0.5 to 1.0) |
| `CORS_ORIGIN` | (none) | One other origin allowed to call the API, such as `https://your-site.example` |
| `TRUST_PROXY` | (off) | Set to `1` only behind a proxy that appends `X-Forwarded-For` |
| `NODE_ENV` | `development` | Read by the server but does not currently change its behaviour |

The server refuses to start if the port, provider, key, limits, threshold or timeout are invalid.

## How BriefReady works

```text
Request → Find requirements → Check quotes and support → (AI mode: second check) → Brief, checklist, questions
```

1. **Input checks.** The request must be non-empty and within the length limit.
2. **Find requirements.**
   - *Rules preview* matches known deliverable and feature words, keeps phrases such as "payment functionality", lists each item once, and marks conflicting mentions Unclear.
   - *AI analysis* asks the model for JSON. The server checks its format and retries once if it is invalid. If it still is, you get an error.
3. **Evidence check.** The quote must be found as whole words. Small typos are tolerated in longer quotes, but numbers and negations must match. For a Confirmed item, its key words must appear there, and rules look for negation, rejection, hesitation, questions, past features and other people's features. Failing items become Unclear or Missing.
4. **Second AI check (AI mode only).** A second call asks whether the client really requested each item that is not Missing. It can **only downgrade** Confirmed to Unclear. If it fails, nothing stays Confirmed.
5. **Vague words and deadline.** The server scans the original text for vague terms and a date in both modes.
6. **Assembly.** The server, not the model, builds the brief. Deliverables and features come from Confirmed items only. Unknown values read "To be confirmed". The response is validated before it is sent.

## API documentation

### `GET /api/health`

```json
{ "status": "ok", "version": "1.1.0", "provider": "rules-preview", "ai": false, "model": null }
```

### `POST /api/analyze`

Send `Content-Type: application/json` with exactly one field:

```json
{ "requestText": "I need a website with a contact form." }
```

A `200` response contains:

| Field | Contents |
|---|---|
| `analysisId` | Random ID for this analysis |
| `engine` | `rules-preview` or `ai:<model>` |
| `original` | The request, trimmed |
| `requirements` | `id`, `category`, `text`, `status`, `evidence`, `uncertainty`, `evidenceVerified` |
| `vagueTerms` | `term`, `evidence`, `note`, `position` |
| `missingDecisions` | `id`, `topic`, `whyItMatters`, `priority` |
| `brief` | `objective`, `deliverables`, `pages`, `features`, `constraints`, `deadline`, `contentOwner`, `acceptanceCriteria` |
| `checklist` | `id`, `item`, `sourceId`, `done` |
| `questions` | `id`, `question`, `priority`, `relatedId`, `origin` |
| `warnings` | Notes about downgraded items |

Errors share one shape:

```json
{ "error": { "code": "EMPTY_INPUT", "message": "Please paste a client request first.", "retryable": false } }
```

| Code | HTTP | Meaning | Retryable |
|---|---|---|---|
| `EMPTY_INPUT` | 400 | Text is missing or blank | No |
| `INVALID_JSON` | 400 | Bad JSON, wrong content type or extra fields | No |
| `INPUT_TOO_LONG` | 413 | Request is too long | No |
| `NOT_FOUND` | 404 | Unknown path | No |
| `METHOD_NOT_ALLOWED` | 405 | Wrong HTTP method | No |
| `RATE_LIMITED` | 429 | Too many requests; see `Retry-After` | Yes |
| `PROVIDER_ERROR` | 502 | AI service failed or is unreachable | Yes |
| `INVALID_AI_OUTPUT` | 502 | AI reply was unusable | Yes |
| `PROVIDER_TIMEOUT` | 504 | AI service took too long | Yes |
| `INTERNAL_ERROR` | 500 | Server error | Yes |

A failure in the second AI check does not return an error. The response succeeds with the affected items marked Unclear.

## Project structure

| Path | Purpose |
|---|---|
| `BriefReady_Server.js` | Serves the website and API; runs the analysis |
| `BriefReady_evidence.js` | Quote location and support rules |
| `BriefReady_Website.html` | The built, single-file website that the server serves |
| `BriefReady_body.html` | Page layout source |
| `BriefReady_style.css` | Style source |
| `BriefReady_app.js` | Input, results, editing and copying source |
| `BriefReady_assistant.js` | Help panel source |
| `BriefReady_stage.js` | Hero animation source |
| `test/unit.test.js` | Evidence, assembly and rules tests |
| `test/http.test.js` | API tests with a fake AI service |
| `test/cors.test.js` | CORS header tests |
| `test/evaluate.js` | Scores the evidence checker against a dataset |
| `test/dataset.json` | Main labelled cases |
| `test/holdout.json` | Holdout cases |
| `test/phase2.json` | Further realistic cases |

There is no build script. After editing a frontend source file, make the same change in `BriefReady_Website.html`.

## Testing

No packages or real API key are needed. Run from the project folder:

```bash
node --test test/unit.test.js test/http.test.js test/cors.test.js
node test/evaluate.js
node test/evaluate.js test/holdout.json
node test/evaluate.js test/phase2.json
```

`evaluate.js` measures the evidence checker only; its default dataset is `test/dataset.json`. The HTTP tests start local servers. Remove or rename any `.env` file first, as its settings can affect them.

To include the second AI check, set `LLM_PROVIDER` and `LLM_API_KEY`, then run `node test/evaluate.js test/dataset.json --verify`. This makes one paid-API call per case and pauses between cases.

## Privacy and security

**Data**
- The server does not store requests or results. A page refresh clears the screen.
- In AI mode, your request is sent to the selected provider (Anthropic or Groq), usually twice: once to extract and once to verify. The second call includes the extracted items and quotes. The provider's data policies apply.
- Your browser loads fonts from Google Fonts.

**Keys and logs**
- The API key stays on the server and is not sent to the browser or logged by BriefReady.
- Normal logs hold events, status codes and timings, not request text or AI replies.
- **Exception:** when Groq returns an HTTP error, up to 500 characters of its error message are logged. That message could contain request content.

**Protection and deployment**
- Responses carry security headers, including a Content Security Policy that still allows inline scripts and styles.
- The rate limit is in memory: it resets on restart and is not shared between instances.
- There is no user authentication. Anyone who can reach an AI-enabled server can use your API quota.
- The server speaks plain HTTP. For public use, put it behind HTTPS, add access control and review these settings.
- `CORS_ORIGIN` controls which browser origin may read responses. It is not access control. The bundled page calls the API on its own origin.

## Known limitations

- **Editing a status does not update the draft brief.** An item you change from Confirmed to Unclear can still appear in the brief and copied text. Check the brief before sharing.
- **Rules do not understand meaning.** They can confirm something wrongly (for example, after "Instead of a blog…") or downgrade a clear request.
- **Rules preview knows a small set of words.** It will miss items such as a booking system or newsletter.
- **AI can miss or misread details.** The second check reduces risk but does not remove it.
- **The brief is basic.** The objective is generic, pages use a placeholder, and constraints and acceptance criteria are not filled in.
- **Dates are pattern matches.** The first date found is used as the deadline, even if it means something else.
- **Changing a question's priority does not re-sort the list.**
- **English-focused** wording rules.
- **Not yet verified:** live AI providers, and automated testing of the browser interface.

## Contributing

Bug reports and suggestions are welcome through [GitHub Issues](https://github.com/mr-shivam06/BriefReady/issues). Please include:

- The steps and a sample request (remove private client details)
- What you expected and what happened
- Your Node.js version and analysis mode

For code changes, keep pull requests small, add a test where possible, and run all the commands under [Testing](#testing). Never include API keys or `.env` files.

## Licence

No licence has been selected yet, so no permission to reuse or redistribute this code is currently granted by the project.

---

**BriefReady: ask the right questions before you build.**