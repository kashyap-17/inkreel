# Development record

The significant changes to Inkreel, why they were made, whose call each was, and what was checked. Moved here from the README on 24 Dec 2026. The full log is `devlog.md`; each decision and its reasons are in `decisions.md`.

| Date | Change | Why, and whose call | Checked | Commits |
|---|---|---|---|---|
| 7 Nov | Plan, decisions, first build | A words-first flow; most work on the phone; one small server only to hold the key. Claude proposed the stack; I changed it to Android and Gemini | Stack and model terms against Google's documentation | [9b43eb8](https://github.com/kashyap-17/inkreel/commit/9b43eb8), [0ef58ff](https://github.com/kashyap-17/inkreel/commit/0ef58ff) |
| 7 Nov | Rebuilt words first | My correction: the first screen described only photos, against the plan | Clicked through in Chrome | [1c400e1](https://github.com/kashyap-17/inkreel/commit/1c400e1) |
| 8 Nov | Inkreel splits the writing, not the person | My correction: people write before they know which photos they have | Unit tests for sentence splitting; checked in Chrome | [d890f0c](https://github.com/kashyap-17/inkreel/commit/d890f0c) |
| 8 Nov | Photo search instead of photo descriptions | My proposal: embeddings scale to any number of photos; an LLM rewrites feelings into what a camera would see | Research on text-to-image retrieval (sources in `docs/decisions.md`) | [f6cbf9c](https://github.com/kashyap-17/inkreel/commit/f6cbf9c) |
| 10 Nov | Core loop end to end; "moments" replaced by stacks of near-identical shots | My call, from my own album: good, different shots fell within minutes of each other | 61 unit tests; the whole flow in Chrome | [0f4976b](https://github.com/kashyap-17/inkreel/commit/0f4976b) |
| 13 Nov | Photo errors reported; stanzas kept; several readings per line | My first phone test: photos failed to open, a couplet was split, searches invented details; several readings per line was my idea | Error reports in the server log; 74 unit tests; the full flow in Chrome | [904e60b](https://github.com/kashyap-17/inkreel/commit/904e60b), [9b932e2](https://github.com/kashyap-17/inkreel/commit/9b932e2), [3f96e7f](https://github.com/kashyap-17/inkreel/commit/3f96e7f) |
| 16 Nov | Photo count control; more photos than lines; weak photos set aside | My review of the copy: "add just the photos you want" didn't hold for short captions; I asked for blurry photos to be set aside | 90 unit tests; Chrome runs with drawn test photos | [35cca94](https://github.com/kashyap-17/inkreel/commit/35cca94), [81e3a8d](https://github.com/kashyap-17/inkreel/commit/81e3a8d), [6f8157a](https://github.com/kashyap-17/inkreel/commit/6f8157a) |
| 16 Nov | Browser tests saved in the repo | I asked for tests that can be repeated; earlier run-throughs were throwaway scripts | Caught an empty "Add a photo" list on the first run | [d3e26c6](https://github.com/kashyap-17/inkreel/commit/d3e26c6) |
| 16 Nov | Matching that never gets stuck | My phone test: matching took about 10 minutes while Gemini was busy; I asked for a progress bar | Server log per call; next phone test matched in 8 s | [8f688ba](https://github.com/kashyap-17/inkreel/commit/8f688ba), [e19ca20](https://github.com/kashyap-17/inkreel/commit/e19ca20), [8425050](https://github.com/kashyap-17/inkreel/commit/8425050) |
| 16 Nov | Picked photos copied before decoding | Android withdrew access partway through (up to 28 of 32 photos failed) | Reproduced in Chrome: 4 of 30 before, 30 of 30 after | [9bf8ede](https://github.com/kashyap-17/inkreel/commit/9bf8ede) |
| 16 Nov | Write with Inkreel; invite code on the start screen | A way in for people without writing; moving the invite code to the start was my call | 15 browser tests; one live draft | [3ecc9e3](https://github.com/kashyap-17/inkreel/commit/3ecc9e3) |
| 16–17 Nov | Draft prompt, versions 2 to 11 | I rejected drafts that listed my answers back and set the new direction: thoughts as hints, places as hashtags, sources on every line | Each version run on the same answer sets; outputs in `web/experiments/` | [ed8ba69](https://github.com/kashyap-17/inkreel/commit/ed8ba69), [12b245d](https://github.com/kashyap-17/inkreel/commit/12b245d), [bcd2136](https://github.com/kashyap-17/inkreel/commit/bcd2136), [4ea2457](https://github.com/kashyap-17/inkreel/commit/4ea2457) |
| 17 Nov | Backup requests for photo indexing | My phone test: matching stalled at "23 of 29" on one hung request | Unit tests for backups; real matching in 23 s | [ab2f3bc](https://github.com/kashyap-17/inkreel/commit/ab2f3bc) |
| 17 Nov | Flow and architecture diagrams as built | The plan's diagrams were out of date | Checked against the code | [df1b5a9](https://github.com/kashyap-17/inkreel/commit/df1b5a9) |
| 3–4 Dec | Look-alike shots taken seconds apart count as one scene; photos the phone refuses are retried and can be picked again | My phone recording: one line got two near-identical shots, and 4 of 22 photos were refused; the next run's test record showed the first threshold (0.9) was just too high, and I chose 0.85 | 128 unit tests, 16 browser tests; thresholds from similarities measured on my phone | [9d71836](https://github.com/kashyap-17/inkreel/commit/9d71836), [7236381](https://github.com/kashyap-17/inkreel/commit/7236381), [a55bb10](https://github.com/kashyap-17/inkreel/commit/a55bb10) |


## AI assistance

**Tools.** I built Inkreel with the assistance of [Claude Code](https://claude.com/claude-code) (Anthropic's coding agent, Claude Opus models). I set the direction, made the design decisions and tested on my phone; Claude Code generated code, tests, prompt experiments and documentation from my instructions, which I reviewed and changed. It also helped draft the README and the documentation. Gemini is not an assistant here: it is the model inside the app.

**What I asked for, and what I changed.** A few examples (more in `docs/devlog.md`):

- Asked for an MVP stack. It assumed an iPhone and the Claude API; I chose Android, which I use, and Gemini, for cost.
- It proposed asking questions next to each group of photos. I rejected that because it makes the flow photo-first; we checked the research on story-led photo telling and kept words first.
- I proposed matching by search: an LLM rewrites each line for an image-embedding model, instead of describing every photo. Claude checked the research and built it.
- It drafted captions that listed my answers back. I rejected prompt versions 2 to 8 and set the direction for 9 to 11: thoughts as hints, places as hashtags.
- It deleted finished experiment scripts. I asked that every experiment be kept; they are now in `web/experiments/`.

**How I checked the results.**

- Every change runs the unit tests (`npm run check`); screen changes also run the browser tests in Chrome.
- I tested each significant change on my phone with my own photos, with tester mode sending a record of the session to the server log, which I read with Claude.
- It made mistakes that these checks caught: a `.gitignore` rule that hid a code folder from the first deploy; agreeing with my description of a draft before seeing my inputs (each draft is now logged); misreading a Gemini quota error (corrected in the experiment results).
- Every number in the README and docs was checked against the development log and the test output.

## Original, reused and assisted work

- **Original (mine):** the idea and positioning, every design decision recorded in `docs/decisions.md`, the direction for each prompt and the verdict on its output, the phone tests, the screenshots, and the literature review.
- **Reused:** open-source libraries under their own licences (Next.js, React, Zod, exifr, `@google/genai`, Vitest, Playwright); Google's Gemini models through their API. No code was copied from other projects.
- **Assisted:** code, tests, prompt experiments, documentation, produced with the assistance of Claude Code from my instructions and reviewed by me, as described above.

