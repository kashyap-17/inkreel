# Inkreel

**Your camera roll, your story.**

Write a few lines about your photos, or a whole poem. Inkreel finds the photo in your album that fits each line, tells you why it picked it, and gives you a carousel and caption ready to post. Your words are never reworded, and anything the AI writes is marked.

<p align="center">
  <img src="docs/images/02-your-words.jpg" width="160" alt="I have writing: a short poem typed into Inkreel">
  <img src="docs/images/07-lines.jpg" width="160" alt="Write with Inkreel: drafted lines, each showing which of your thoughts it came from, with your own words highlighted">
  <img src="docs/images/03-matches.jpg" width="160" alt="Your matches: each line with the photo Inkreel picked and a one-line reason">
  <img src="docs/images/04-swap.jpg" width="160" alt="Choose another photo: Inkreel's next picks with reasons, photos from around then, and the rest of the album">
  <img src="docs/images/05-post.jpg" width="160" alt="Your post: the carousel in the order of the writing, with the caption">
</p>
<p align="center"><sub>Real runs on an Android phone with my own photos: your own writing, or lines drafted with Inkreel → matches with reasons → swap any photo → post.</sub></p>

**Try it:** deploy your own copy with your own free Gemini key in a couple of minutes (below), or message me for an invite code to the live app. Best on an Android phone in Chrome; also works in Chrome on a computer (sharing works best on a phone). Not yet tested on iPhone.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fkashyap-17%2Finkreel&root-directory=web&project-name=inkreel&env=GEMINI_API_KEY,INVITE_CODE&envDescription=GEMINI_API_KEY%3A%20your%20key%20from%20Google%20AI%20Studio.%20INVITE_CODE%3A%20a%20long%20code%20you%20choose%3B%20you%20enter%20it%20on%20the%20start%20screen.&envLink=https%3A%2F%2Faistudio.google.com%2Fapikey)

## Why

Most AI photo tools start from the photos and write the words for you. The result rarely sounds like you, and if you already know what you want to say, you still have to dig through the album yourself. Inkreel works the other way round: your words first, then the photos that fit them.

## What it does

<p align="center">
  <img src="docs/images/01-start.jpg" width="190" alt="Start screen with two choices: I have writing, and Write with Inkreel">
  <img src="docs/images/06-answers.jpg" width="190" alt="Write with Inkreel: four short prompts answered with a few words each">
  <img src="docs/images/08-consent.jpg" width="190" alt="Before anything is sent: what goes to Google's Gemini, and a match-by-hand option">
</p>

- **Two ways in.** *I have writing:* paste anything, and the caption is your text exactly as typed. *Write with Inkreel:* jot a few words under four prompts (a moment, a place or thing, how it felt, anything else); the AI drafts 2–4 lines, each showing which of your thoughts it came from, with your own words highlighted. Edit, drop or redraft any line.
- **A photo for each part of your writing,** with a short reason for every pick. A post never repeats a shot: near-identical photos taken seconds apart count as one scene.
- **Change anything.** Swap a photo (Inkreel's next picks, photos from around the same time, or anything else), add or remove photos, move a line, undo.
- **Share.** A 4:5 carousel and caption, through the phone's share sheet.
- **Private by default.** Photos are read, checked and grouped in the browser. Nothing leaves the phone until you agree, and then only small copies with location and camera details removed. The server keeps nothing.

## How it works

```mermaid
flowchart LR
  subgraph Phone["Phone browser"]
    W[Your writing] --> S[Sentences, split in code]
    P[Your photos] --> PP[EXIF, blur and exposure checks,<br/>perceptual hashes, stacks]
    M[Matching in code:<br/>cosine scores, time hints,<br/>one photo per part]
  end
  subgraph Server["Next.js API routes on Vercel (stateless)"]
    Q[Search phrases<br/>Gemini 3.5 Flash-Lite]
    E[Embeddings<br/>Gemini Embedding 2]
    C[Check each pick, write the reason<br/>Gemini 3.5 Flash-Lite]
  end
  S --> Q --> E
  PP -->|small copies, after consent| E
  E --> M --> C --> R[Matches with reasons]
```

1. **The writing becomes photo searches.** An LLM rewrites each sentence into up to three phrases describing what a camera would actually see.
2. **Photos and phrases go into one embedding space.** Each photo is embedded once, as an image, and saved on the phone, so editing a line only re-runs that line's searches.
3. **Code does the choosing.** It scores every photo against every phrase, decides where the writing breaks between photos (keeping stanzas together where it can), and picks one photo per part, at most one per stack of look-alikes.
4. **The LLM checks and explains.** It sees only the chosen photos, confirms each fits, and writes a one-line reason. When nothing fits, the card says "No strong match" rather than pretending.

Stack: Next.js 16, React 19, TypeScript, plain CSS · Zod schemas shared by browser and server · exifr and canvas for the photo pipeline · IndexedDB for the draft · `@google/genai` · Vitest and Playwright · Vercel.

## Engineering decisions

The full list, with reasons and alternatives, is in [docs/decisions.md](docs/decisions.md).

| Decision | Why | Evidence |
|---|---|---|
| **Match by search, not by describing every photo** | Captioning every photo with an LLM costs more with every photo and every query. Embedding each photo once and searching scales to any album size. The LLM only sees the few photos it checks. | Research on text-to-image retrieval; works the same for 23 photos or 500 ([f6cbf9c](https://github.com/kashyap-17/inkreel/commit/f6cbf9c)) |
| **Split the writing in code, never with the LLM** | An LLM that splits text can quietly change it. Splitting only at sentence breaks guarantees the caption is the person's text exactly. | Unit tests on sentence splitting; a couplet split mid-stanza in the first phone test led to a stanza rule ([d890f0c](https://github.com/kashyap-17/inkreel/commit/d890f0c), [9b932e2](https://github.com/kashyap-17/inkreel/commit/9b932e2)) |
| **Flash-Lite over Flash, with backup requests** | On a busy free API, Flash took 25 s or more and sometimes hung. Lite answers in 1.5–3.5 s. A second request goes out if the first is slow. | Matching took ~10 minutes while Gemini was busy; after the change, 7–23 s on the phone ([8f688ba](https://github.com/kashyap-17/inkreel/commit/8f688ba), [ab2f3bc](https://github.com/kashyap-17/inkreel/commit/ab2f3bc)) |
| **Copy picked photos before decoding them** | Android withdrew file access partway through reading a large pick. | Reproduced in Chrome: 4 of 30 photos read before, 30 of 30 after ([9bf8ede](https://github.com/kashyap-17/inkreel/commit/9bf8ede), [7236381](https://github.com/kashyap-17/inkreel/commit/7236381)) |
| **One photo per scene** | Shots taken seconds apart are stacked by time and perceptual hash; after indexing, stacks whose embeddings are ≥ 0.85 similar count as one scene. | A phone run gave one line two near-identical shots; the next run's similarities showed 0.9 was too strict ([9d71836](https://github.com/kashyap-17/inkreel/commit/9d71836), [a55bb10](https://github.com/kashyap-17/inkreel/commit/a55bb10)) |
| **Drafts treat your thoughts as hints, and show their sources** | Early prompts listed the answers back; later ones invented small facts. Each line now shows which thoughts it came from, and named places become hashtags. | Prompt versions 2 to 11 run on the same answer sets, every output kept in [web/experiments/](web/experiments/) |

## Testing

- **128 unit tests** (Vitest): sentence splitting, chunking, stacks and scenes, time hints, EXIF and photo quality, the flow reducer, drafted-line checks, Gemini calls and backups.
- **18 browser tests** (Playwright, real Chrome) run the whole flow with staged server replies: busy, slow and rejected AI calls, photos that fail to open, a reload mid-flow. Two of them call Gemini live.
- **Phone runs** on the live app with my own albums, with tester mode sending a record of each session to the server log. Across three London runs I kept 13 of Inkreel's 15 picks.

<p align="center">
  <img src="docs/images/09-ai-busy.jpg" width="260" alt="Finding your matches: the AI is busy, trying again in 6 s, while the bar keeps moving">
  <img src="docs/images/10-no-strong-match.jpg" width="200" alt="A browser test with staged test images: a part marked No strong match">
</p>
<p align="center"><sub>Failure paths in the browser tests: the AI is busy, and no photo fits.</sub></p>

How to repeat it: [docs/testing.md](docs/testing.md).

## Built with an AI coding agent

I built Inkreel with [Claude Code](https://claude.com/claude-code). I set the direction, made the product and design decisions, and tested every significant change on my phone; Claude Code wrote most of the code, tests and prompt experiments from my instructions, and I reviewed and corrected them. Gemini is the model inside the app.

A few of my calls that changed the build:

- Words first. A proposal to ask questions next to each group of photos made the flow photo-first again; I rejected it.
- Matching by search, an LLM writing photo searches for an embedding model, was my idea.
- I rejected draft prompts 2 to 8, which listed my answers back, and set the direction for 9 to 11.
- Every prompt experiment is kept with its output, so a prompt change can be compared on the same inputs.

The dated record of changes, whose call each was and how it was checked: [docs/development-record.md](docs/development-record.md). The working log: [docs/devlog.md](docs/devlog.md).

## Status

**Works and is deployed:** both writing modes, matching with reasons, swapping and editing, the carousel and caption, sharing, and the failure paths above. Tested on Android in Chrome.

**Not finished:**

- Text on the images (the words go in the caption for now).
- Converting HEIC photos the browser can't open, so iPhone photos may fail.
- Keeping swapped photos when more photos are added after matching.
- Testing with other people. So far it has one user, who built it.

**Known limits:** Google's models are sometimes overloaded, and drafted lines still invent small details now and then.

## Run it yourself

You need a Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey); the free tier is enough to try it. Never commit the key.

**On Vercel:** use the Deploy button above. It forks the repo, sets the root directory to `web`, and asks for two values: `GEMINI_API_KEY`, and `INVITE_CODE`, a long code you choose and then enter on the start screen. Without `INVITE_CODE`, the deployed server refuses every AI call, so a public address can't use up your key.

**On your computer** (Node 26, see `web/.nvmrc`):

```sh
cd web
npm ci
cp .env.example .env    # then set GEMINI_API_KEY
npm run dev             # http://localhost:3000
npm run dev:phone       # also reachable from a phone on the same Wi-Fi
```

**Checks without any key:**

```sh
npm run check           # typecheck, lint, unit tests
npm run test:browser    # the whole flow in Chrome with staged server replies
```

Which model each call uses is set in `web/src/config/ai.ts`; prompts are in `web/src/server/prompts/`, versioned.

## Repository

- `web/`: the app. `src/lib/` holds the browser-side logic (photos, words, matching, flow), `src/server/` the only code that talks to Gemini, `e2e/` the browser tests, `experiments/` the prompt experiments.
- `docs/`: [plan](docs/plan.md) (flow, architecture, model calls), [decisions](docs/decisions.md), [testing](docs/testing.md), [market notes](docs/market.md), [development record](docs/development-record.md), [devlog](docs/devlog.md).

## Licence

MIT with the Commons Clause (see `LICENSE`): use, copy and modify it freely, but don't sell it or a service whose value comes mainly from it. Source-available, not open source.
