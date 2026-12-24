# Decisions

Technical and product decisions for Inkreel, with the reason for each. Newest changes are noted with a date. If a decision changes, update its entry and say why.

## Flow: words first, in every mode (7 Nov 2026)

The user starts with their thoughts, feelings and words, and adds photos after. Inkreel then finds the photos that fit the words. This is what sets it apart: other tools start from the photos and write words for them.

The first screen asks how the user wants to tell the trip:
- **I have writing** (fully yours): paste or type; used exactly as written.
- **Help me write** (AI writes from your input): four light prompts answered before any photos are added; the AI writes from the answers only. Shown on the start screen as "Write with Inkreel". Design in "Write with Inkreel" below (16 Nov), which replaces the earlier question list.
- **Mix** (hybrid): the user's writing stays; the AI suggests extra lines (whole new lines, never edits to the user's lines), each accepted or rejected. MVP version: a list of suggested lines with accept/reject, not inline tracked changes. **Dropped for now (18 Nov 2026, owner):** Write with Inkreel, with every line editable and its sources shown, covers most of this need, and a third mode adds screens without a clear gain. Revisit if testers ask to keep their own lines and add AI ones.

All three modes end in the same thing: one write-up, with each part marked as the user's or the AI's. Everything after that is identical for every mode: photos → matches → preview and share. The AI never sees the photos while writing.

- **Not chosen:** per-moment questions shown next to photos. That makes the flow photo-first, like existing AI travel journals.
- **Build order:** fully yours first, then help me write, then mix. Help me write is how people without writing get in; mix has the most UI and the fiddliest rules, so it goes last. The first screen shows two choices, "I have writing" and "Write with Inkreel"; help me write was built on 16 Nov, mix isn't yet.
- **Provenance:** AI text always looks different from the user's words, with a toggle in the preview to keep or hide the marking in the final post.

## Write with Inkreel: one writing surface, drafts traced to the user's words (16 Nov 2026)

Designed with the owner from the review's papers and further reading (records in Zotero, tag `inkreel-litreview`). Built on 16 Nov.

**What the research says** (the parts the design rests on):
- Ownership follows contribution and felt control: writing it yourself gave clear ownership; getting, choosing or editing AI text all left it feeling mostly the AI's, about equally; editing shifted control back most. Personalising the AI on the person's own writing didn't change ownership. Most people still signed AI text as their own (Draxler et al. 2024).
- More AI scaffolding costs more ownership: paragraph suggestions lowered it more than sentence ones (Dhillon et al. 2024). Suggestions on request, small units, and anchoring to the writer's own voice help (Zhang, Bu and Dhillon 2026, preprint).
- Writers don't want to hand over the ideas (Biermann et al. 2022; read through the university's summary only). Authenticity rests on where the content comes from and on lived experience (Hwang et al. 2025; partly read).
- AI suggestions shift what people write, mostly unnoticed (Jakesch et al. 2023), so the AI adds no content the person didn't give.
- "What happened" is the strongest memory cue, then "where", then "who"; "when" is weakest; several cues beat one (Wagenaar 1986; Burt 1992). AI-generated open questions helped recall in a small study, but one was insensitive (Jeung et al. 2024), so fixed prompts come first.

**Input: one writing surface with four labelled sections** (not placeholder text, not separate boxes, not tappable prompts above a box):
1. A moment you keep thinking about
2. A place or thing that stands out
3. How it felt
4. Anything else
- Dropping "Anything else" was proposed while building; the owner kept it (16 Nov). The nudge suggests only the first three.
- Headings are labels that stay visible; each section grows as you type; empty ones are skipped. Chosen over prompts above one box (the owner: only one prompt gets used per attempt) and over separate boxes (reads as a form).
- **One nudge, once:** on "Next: draft it with Inkreel" with only one section filled: "A second detail makes the lines more yours. Add a place or how it felt?" with "Add one" and "Draft anyway". Never blocks.
- **Before the draft is sent:** a line by the button says the answers go to Google's Gemini AI to draft the lines. The invite code is asked for on the start screen (see "Access").

**The draft:**
- A few short lines (about 4–8), from the answers only, keeping the person's own phrases where they fit, no invented people, places or events, no photos as input. Each line comes with the section it draws on and the exact phrase.
- **Each line shows where it came from,** like a photo match's reason: "From your answer: 'the market at dusk'". The quote is checked in code against the answers and dropped if it isn't there. A line with no confirmed source, or naming a capitalised person or place not in the answers, is flagged "check this line".
- **The person's exact words inside a line are highlighted** (runs of two or more words found in the answers that include at least one word that isn't a stopword).
- **Not every line styled as AI:** one light "Written with Inkreel" label on the draft and on matches made of these lines (the mode itself is AI-assisted; the source and highlights say more). The caption stays plain text.
- **Each line can be edited in place or dropped** (editing first: it moves control back to the person). **"Change my answers"** goes back to the sections with the text kept; **"Draft again"** writes a new draft. Then "Next: add photos", and the rest of the flow is the same as for own writing.
- **Model:** Lite (`gemini-3.5-flash-lite`, the newest Lite) with backup requests at 6 s and 12 s, 25 s in all. The owner asked for Flash first; compared on 16 Nov with prompt `draft-v2` on three short, realistic answers ("sunset at the beach" + "calm"; "tiny ramen place near the station" + "so happy, full"; "dancing at my cousin's wedding" + "first time all of us together in years"): 3.6 and 3.5 Flash wrote nearly the same lines as Lite but took 14–43 s; 3.8 Flash was busy or hung every time; Lite took 1–6 s (once 40 s, which the backups cover). With few words and a rule to add nothing, there's little for a stronger model to do. Temperature 0.9 (the other calls use 0.4), so "Draft again" gives a different draft. Quality to be judged in the owner's tests.
- **Prompt history (16 Nov).** v1 asked for 4 to 8 lines, which pads short answers. v2 (after the owner's review) kept as many of the person's words as possible: on the owner's first real test (moment "How blue the sky was", place "Hyde Park, the birds around", felt "Dreamy", other "Both nature and pubs etc were great") it returned the four answers in order with "It felt" added, which the owner rejected: the draft has to read as an Instagram caption. v3 (caption as the goal) and v4 (answers are notes, not lines; a worked example on another subject) still copied answers whole on Lite, partly because each line had to quote the words it used.
- **Prompt `draft-v6`, as built:** the answers are notes; write 2 to 5 short lines that read as one caption with rhythm and a clear mood; fresh words except the specific things named (places, food, objects, names, numbers), which stay as written; rework phrasing ("how big the waves were" becomes a line about the waves); natural grammar, and no word attached to something it wasn't about; show the feeling through details, never "It felt …" or "I felt …"; describe more vividly but add no new facts; first person, in their tone; no hashtags, emojis or stock phrases; a worked example on an unrelated subject; each line's quote is 1 to 4 key words, so lines aren't built around long exact quotes. On the owner's answers, Lite now writes e.g. "Hyde Park under the endless blue sky, / with the birds drifting by / and dreamy afternoons drifting into cozy pubs.": a caption, though Lite still slips in small details ("afternoons", "cozy").
- **v7 tried and dropped, v8 built (16 Nov evening).** The owner's second test (moment "Sunset in camden, full on punk", place "Hyde Park, beautiful lake", felt "Peaceful but also lively", other "The blue skies, the bus rides") gave on v6 "bus rides under blue skies / by the beautiful lake in Hyde Park / sunset in camden turning full on punk / peaceful yet so lively"; the owner: three lines good, "by the beautiful lake in Hyde Park" makes it bad. v7 (answers as hints, the whole caption from the model, sources found in code, two worked examples) was worse on Lite: garbled words, whole answers copied. v8 is v6 plus one rule: a place or thing never gets a line of its own, it's tied to what happened there. On the same answers Lite now writes "bus rides under blue skies / past the beautiful lake in Hyde Park / to a sunset in camden, full on punk / somehow peaceful but also lively" (the same thread in three tries).
- **New direction, 17 Nov (owner): answers are hints, not words to reuse.** Every prompt up to v8 tried to keep as many of the person's words as possible; on Lite that always came back as the answers reworded, one line per answer, and 3.6 Flash's one answer on the "hints" prompt was the same. The owner: capture the spirit of what they wrote, not stuff their words in; named places can go as hashtags. This replaces "keep their own phrases" and "no hashtags" for this mode. Kept: no invented people, places, events or small specifics; first person, in their tone; no stated feeling; no clichés or emojis; the "Written with Inkreel" label. Since most lines are now in Inkreel's words, "From your answer" and the highlights will show only where the person's words survive.
- **v9 and v10, tested on Lite only** (the owner: Lite first, Flash only once Lite is half decent; Flash's ~20 free requests a day were overloaded on 17 Nov morning anyway). v9 (hints; named places as hashtags) gave the first drafts that read as posts, but invented small facts ("four miles", "heavy coat"), dropped the ramen place, and sometimes left off "#". v10 adds: no invented numbers, distances, times, clothes, food, drinks or objects; things singled out that aren't named places stay in the lines; a capital at the start of every line; "#" added in code. On the owner's Camden answers: "Blue skies over the lake today. / Bus rides watching the city move. / Loud punk and quiet water all at once. / #Camden #HydePark". Full outputs in `web/experiments/drafts/results/`. Wired into the app on 17 Nov (prompt `draft-v10`, Lite, temperature 1): the model returns lines and hashtags only; hashtags are cleaned in code ("#", no spaces, at most four), shown under the lines where each can be removed, and added at the end of the caption on a line of their own, never matched to photos. Lines show "From your answer" only where the person's words survive; there's no per-line "In Inkreel's words", since the draft is labelled as a whole.
- **Every line shows its reason again; highlights by single words (17 Nov, owner's test of v10).** With answers as hints, most lines kept no run of two words, so most showed no source at all, against "every line shows where it came from". Prompt `draft-v11` (v10 plus one instruction, tested on Lite first: `results/2026-11-17-v11-lite.md`) has the model name, for each line, which answers it draws on, never quoting them; the line shows "From your thoughts: '…' · '…'" with those answers, or "In Inkreel's words" when it names none. Code keeps only answers that were given. Highlighting stays in code, not the model: any of the person's words that isn't a small word ("punk", "lake"), a word of four or more letters one letter off, for typos ("skis" and "skies"), and runs of their words as before.
- **Sources found in code too:** when the model's quote for a line isn't in the answers, Inkreel uses the line's longest run of the person's words instead; a line with none shows "In Inkreel's words". "Check this line" is kept for names the answers don't have.
- **"It felt …" check in code:** small models still write lines that only state the feeling. If a draft has one, the server asks once more (when the first answer came within 15 s) and keeps the cleaner draft.
- **Flash first, one switch away:** `DRAFT_FLASH_FIRST` in `src/config/ai.ts` asks `gemini-3.6-flash` first and has Lite step in at 20 s, or at once when Flash is busy or out of quota (tested: Flash's 429 gave a Lite draft in 1.9 s). Off for now: Flash allows about 20 requests a day on the free tier and its daily quota ran out during the 16 Nov comparisons; the owner tries it on 17 Nov. Gemma 4 31B (14,400 a day) was tried as well but was overloaded.
- **Messages:** the questions screen is headed "A few thoughts for your caption" with "Write about one or more. A few words is enough. Inkreel turns them into short lines and finds the photos that go with them."; the empty-answers tap says "Write something in at least one section first."; while drafting, "Drafting your lines from your answers…", after 8 s "The AI is slow right now. Still trying…"; under the lines, "Highlighted words are yours."; status and error messages name no vendor (owner, 16 Nov).
- **Test record:** in tester mode each new draft is also sent to the server log, so the lines can be read without reaching the preview.
- **Limit of the name check:** a capitalised word that starts a line or sentence isn't checked, since nearly every line starts with one; an invented name there ("Maria waited…") isn't flagged. Telling names from ordinary words there would need a word list. The prompt forbids invented names; the check is the safety net for names inside a line.
- **Each mode keeps its own writing:** going back and choosing the other way to start doesn't carry text across. The user's own writing is put aside while they write with Inkreel and comes back after, so AI lines are never taken for the user's words (every sentence records who wrote it).

**Not now:** suggested lines inserted into the person's own writing (the "mix" half), follow-up questions written by AI, questions based on the photos.

## Inkreel chunks the writing, not the user (7 Nov 2026)

The user writes freely and doesn't split anything. Inkreel decides where the writing breaks between photos, at matching time, because only then does it know the photos. (Updated 8 Nov: chunking is done in code from the photo-search scores, not by an LLM.)

- **How:** plain code splits the text into sentences (a line break also ends one, so each line of a poem is a sentence). Matching then groups consecutive sentences into chunks and picks a photo for each, using how well each sentence fits each photo (see "Photo selection" below). Chunks are built only from whole sentences in order, so they join back into the exact text. Words are never changed, cut or reordered.
- **Blank lines (13 Nov):** chunks prefer to end where the writer left a blank line (a stanza or paragraph break). A chunk that runs across one costs 0.1 in the chunk score, so stanzas stay whole whenever the photo count allows. Found on the owner's first real test: a poem of three couplets was cut after line 5.
- **Default photo count (13 Nov):** if the user added no more distinct photos than the estimate's top, every one is used and Inkreel only decides which part each goes with. Otherwise one photo per stanza when the writing has stanzas and that falls within the estimate; otherwise the middle of the estimate.
- **More photos than lines (16 Nov):** a post can have more photos than the writing has lines (a one-line caption with five photos). Lines stay the smallest unit; the writing is never split inside a line, because fragments search badly, many captions have no sensible break, and with the words in the caption nobody sees the split (word-level splitting is for text on images). Every line becomes its own part with its best photo; each further photo goes to the part it fits best, minus 0.03 for every photo the part already has, so extras spread out. Inside a part, photos go in the order taken. Chosen by the owner over one part per stanza (reasons stay specific to a line) and over best match first (order taken is predictable). The count goes up to the number of distinct shots (20 at most). Up to 10 distinct shots, the post starts with all of them, since the user picked them on purpose.
- **The user adjusts on the review screen:** move a sentence to the card before or after, split or join cards, or ask for fewer photos, more photos or one photo.
- **Why:** the product is words first, so the user writes before knowing which photos they have. Asking them to split their writing into one piece per photo pushes the hard part onto them.
- **Not chosen:** the user splitting the writing into pieces (by paragraph or line, with join) before photos. It was built first and dropped the same day.

### Photo estimate on the words screen

**Hidden since 16 Nov 2026.** With the words in the caption, the length of the writing doesn't decide how many photos a post has, so "About 2–3 photos" and "Your writing fits about 2–3 photos" read as arbitrary. The user now chooses the count on the photos screen ("How many photos in your post?", − n +), kept when more photos are added and still adjustable after matching. The rule below only sets the starting number (every photo when few are added, else one per stanza, else the middle of the estimate), capped at one photo per line of writing, 20, and the number of distinct shots. The estimate comes back on screen with text on images, where the amount of text per photo matters.

So the user has an idea of the post's size before adding photos, a live line under the text box: "About 4–6 photos. You can change this after matching."

- **Rule:** count words and sentences. Fewest = the larger of words ÷ 40 and sentences ÷ 4. Most = the largest of words ÷ 25 and sentences ÷ 2. Never more than the number of sentences; at least 1; at most 20 (Instagram's limit). Round up.
- **Examples:** a 20-word, 6-line poem → 2–3; one 50-word sentence → 1; 150 words in 9 sentences → 4–6; 600 words in 40 sentences → 15–20, with a note that Instagram allows 20.
- **After photos are added:** capped at the number of stacks (see "Each chunk gets a photo"). **After matching:** the real count, changed with fewer/more/one photo.
- **Tuning:** 25, 40, 2 and 4 are starting values, adjusted on real trips.
- **Not chosen:** paragraphs or stanzas as the guide for the estimate itself (the owner preferred not to depend on layout; stanzas now only steer where chunks break and the default count within the estimate); words alone (a short poem of many lines came out as one photo).

## Photo selection: an LLM writes search queries, embeddings choose the photos (8 Nov 2026)

Proposed by the owner and checked against research. Replaces "Gemini describes 1–3 photos per moment, then a text call matches writing to the descriptions".

**How it works:**
1. **Index the photos:** one image embedding per stack's top pick (after blurry shots and screenshots are set aside and near-identical shots stacked), with Gemini Embedding 2. Embeddings are saved on the phone (IndexedDB), so re-running matching never re-sends photos.
2. **Search queries (text only, Gemini 3.6 Flash):** for each sentence, with the whole write-up as context, the LLM writes a short literal description of a photo that would fit (setting, subjects, time of day, light, weather, activity) and a time hint if the text has one ("morning", "day two"). The queries are internal, never shown as the user's text; the user can see "what Inkreel looked for".
3. **Match and chunk (plain code):** each sentence's query is embedded and scored against every indexed photo, plus a bonus when the time hint agrees with the photo's time. Code then groups consecutive sentences into chunks within the photo estimate, choosing the breaks and photos that fit best overall, with at most one photo per stack.
4. **Check and explain (small images, Gemini 3.5 Flash Lite):** for each chunk, only the chosen photo and two alternatives are sent. The model confirms or flags the match and writes the one-line reason naming something visible.

**Why:**
- **Scale:** an embedding is computed once per photo and reused for every search; an LLM judging photos costs more with every photo and every query. Works for 23 photos or 500.
- **Quality:** on a hard text-to-image test (25 near-identical candidates per caption), Gemini Embedding 2 was statistically level with GPT-4.1 and Claude Sonnet 4.6 (R@1 0.80, 0.79, 0.80) ([Dutta and Kanungo 2026](https://arxiv.org/abs/2608.11343)).
- **Feelings-text needs rewriting first:** CLIP-type models are trained on short literal captions and have shallow language understanding ([positional bias in multimodal embeddings](https://arxiv.org/pdf/2511.11216); [EMNLP 2025](https://aclanthology.org/anthology-files/pdf/emnlp/2025.emnlp-main.709.pdf)). Having an LLM rewrite the text into visual descriptions measurably improves retrieval ([VisRet](https://arxiv.org/abs/2505.20291); [GRAPE](https://www.arxiv.org/pdf/2509.23370)).
- **Same shape as Google Photos' "Ask Photos":** vector search for candidates, then Gemini reviews only the returned photos ([Google, 2024](https://blog.google/products/photos/ask-photos-google-io-2024/)).
- **Better than describing groups of photos:** that sent 1–3 photos per group to an LLM, lost detail, didn't scale, and couldn't choose the best photo within a group.

**Several readings per sentence (13 Nov, queries-v2 and check-v3):** step 2 now writes up to three descriptions per sentence: one close to the words, and up to two different concrete scenes it could mean ("a long climb" → "a steep mountain trail with hikers", "stone steps up to a hilltop temple"). A photo's score for a sentence is its best match across them. Proposed by the owner instead of a stricter single description: lines like "a high ride" have more than one fair reading, and one cautious search misses them. The time of day is set only when the sentence states it, because it adds a bonus to the score; on the first test "days of delight" was read as morning. The reason in step 4 now ties one visible thing to a short phrase quoted from the text ("Stone steps up a hillside, for "a long climb""). Prompt examples must not come from test writing: an example taken from the owner's poem was copied back word for word. Flash got 35 seconds to write the searches, then Lite took over (Flash took 24–57 s in tests, Lite about 1 s with looser readings). Since 16 Nov Lite goes first: see "Waiting and failures in matching".

**Gemini Embedding 2** (`gemini-embedding-2`, stable): text and images in one space; PNG or JPEG; one photo per entry (several images in one entry give one merged vector); dimensions 128–3072 (768 planned). No `task_type` field; text prefixes instead, to be tested. Free-tier limits on the owner's project: 100 requests/min, 30K tokens/min, 1,000 requests/day, so about 100 photos a minute and ~1,000 photos a day. Tokens per image aren't published; measure in Milestone 0. Only top picks are indexed, so a trip needs fewer requests than it has photos.

**Compared in Milestone 0** (owner's 23-photo trip, against the owner's own picks): raw text into an embedding model; LLM queries + an on-phone model (MobileCLIP2 or SigLIP 2 via Transformers.js); LLM queries + Gemini Embedding 2; the old describe-then-match. If the on-phone model is close in quality, switch to it: photos would then never leave the phone to be searched, only the few checked in step 4. Its download size and speed on the owner's phone are unknown.

**Not chosen:** ColPali (built for document pages, not photos); an LLM judging every photo (cost grows with every photo); describe-then-match (above).

## Each chunk gets a photo; near-identical shots are stacked (10 Nov 2026)

Replaces moments (photos grouped by a time gap of about 45 minutes) as the unit of matching. Looking at a real trip, the owner found several different shots worth using within 15 minutes, so "one photo per moment" would block good pairs, and long groups meant nothing to a user. What needed preventing was a post with near-identical slides, and stacks target that directly.

- **Stacks:** a photo taken within 2 minutes of the previous one that also looks nearly the same joins its stack. Each stack has a top pick (the sharpest, best exposed). "Looks nearly the same": a perceptual hash in the browser before indexing; embedding similarity once indexed. Duplicates are stacked, not set aside, so nothing disappears. **Embedding half built (3 Dec 2026):** a phone test showed one part given two shots of the same stalls taken seconds apart; handheld shots shift enough to miss the hash. Once indexed, stacks taken within the 2 minutes whose top picks' vectors are at least 0.9 alike form one *scene*, and Inkreel's suggestions (each part's photo, extra photos, next picks) take one photo per scene. The user can still choose a look-alike, and asking for more photos than there are scenes brings look-alikes in last. 0.9 is a first guess; test records list every close pair's similarity to tune it. **Tuned (4 Dec 2026):** the owner's next phone run gave one line two shots of the same mug 9 s apart at 0.886, just under 0.9, and a near-identical pair at 0.892; different shots taken within the window scored at most 0.81. The threshold is now 0.85. A part's further photos also come from another moment (more than the 2-minute window from its other photos) while any is left, so two different-looking shots of one moment are no longer offered together either.
- **Matching:** each chunk gets the best-fitting photo from the whole trip, with at most one photo per stack in a post. Two different shots from the same few minutes can both be used. Only top picks are indexed (the rest of a stack is near-identical), which also saves requests.
- **Swap on each card:** "Other shots of this" (the rest of the stack), "Around then" (photos within 15 minutes either side), "Elsewhere in the trip" (the next-best matches).
- **Photos screen:** what loaded ("30 photos, 12–15 Mar"), any warnings, and the photos in time order. No groups and no break setting shown.
- **Order** of photos comes from capture time.
- **Starting values,** tuned in Milestone 0: 2 minutes and the similarity threshold for stacks; 15 minutes for "Around then".
- **Same idea as Google Photos:** its stacks hold "nearly identical photos of the same subject that were taken together within a short time frame", with an AI top pick the user can change and the other shots in a strip ([Google Photos Help](https://support.google.com/photos/answer/14169846); [Google, Nov 2023](https://blog.google/products-and-platforms/products/photos/google-photos-organization-updates-november-2023/)). Its Memories filter with plain rules (screenshots, low resolution) and image models (near-duplicates, blur, lighting) ([Google PAIR, 2021](https://medium.com/people-ai-research/a-snapshot-of-ai-powered-reminiscing-in-google-photos-5a05d2f2aa46)).
- **Research on album summaries** splits an album into events and picks photos for importance, quality, variety and coverage ([event image curation patent](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9940544); [diverse album summarisation](https://web.cs.hacettepe.edu.tr/~erkut/publications/neural_summarization_ipta2019); [key photo selection](https://www.sciencedirect.com/science/article/abs/pii/S1047320320301954)). Those systems have no text, so they need coverage. In Inkreel the words decide what is relevant; quality and variety still apply.
- **Not chosen:** keeping moments with a shorter gap (10–15 minutes). Simpler, but it still blocks two different good shots from the same stretch.

## Platform: responsive web app (7 Nov 2026)

Inkreel runs in the browser on phone and desktop. Nothing to install.

- **Why:** one codebase for Android, iPhone and desktop; testers only need a link; no app store.
- **Not chosen:** native Android. Its only real advantage is reading photo location, which grouping doesn't depend on.
- **Later, if needed:** adding to the home screen (PWA) so Inkreel appears in Google Photos' Share menu.

## Stack: TypeScript + Next.js on Vercel (7 Nov 2026)

One TypeScript project for the interface and a small server part.

- **Why:** the photo processing has to run in the browser, which means JavaScript, so one language covers everything. Vercel's free tier hosts it.
- **Not chosen:** a separate Python backend. Only worth it if embedding experiments outgrow the browser.

## Hosting: Vercel address, no custom domain yet (7 Nov 2026)

The app runs on Vercel's free Hobby plan at a `.vercel.app` address: `inkreel-eight.vercel.app` (Vercel added "-eight" because `inkreel.vercel.app` belongs to InkReel.ai). Every push to `main` deploys; the Vercel project's root directory is `web`, where the app lives. HTTPS is included, which the phone's share sheet needs. API keys (Gemini, Langfuse) live in Vercel's environment settings, never in the code.

- **Why:** free, enough for building and testing with an invite link.
- **Revisit before a public launch:** Vercel's Hobby plan is for personal, non-commercial use, so charging or running Inkreel as a business means Vercel Pro or another host such as Cloudflare. Buy a domain at the same time.
- **Name:** "Inkreel" is a working name. Another AI product already uses it (see "Name check" in `market.md`). Run a UK and US trademark search before launch, then decide on the name and the domain together.

## No LLM framework (7 Nov 2026)

No LangChain or LangGraph. Plain TypeScript, with:
- Google's Gen AI SDK (`@google/genai`) for the model calls, using its structured-output option.
- Zod for the output schemas and the checks on every reply.
- The flow as a typed state machine in the browser (a reducer). XState if it grows; it implements statecharts, the same idea as the flow graph in `plan.md`.

- **Why:** the workflow is about ten steps with two to four model calls, and most of it runs in the browser. LangGraph is built for long-running, server-side agent graphs with saved checkpoints; LangChain wraps model calls in its own layer. Both would add a large dependency and hide the exact prompt sent, which we need to see to tune it.
- **Revisit if:** we add an agent for free-form edits (see "Changes the user makes" in `plan.md`).

## Tracing: Langfuse (7 Nov 2026)

Every model call is traced in Langfuse from the server function: prompt version, input, reply, validation result, retries, time and tokens, plus what the user did with each match.

- **Why:** prompt tuning needs to see exactly what was sent and what came back, and to compare prompt versions on the same test set. Seeing which matches users swap shows where matching fails in real use.
- **Limits, because the content is personal:** text only, never photos. On for the owner's own trips; for anyone else only with a separate opt-in on the consent screen. EU data region.
- **Prompts stay in the code,** versioned in git; Langfuse records which version ran. Its prompt management isn't needed.
- **Trade-off:** traces sit with a third party. Self-hosting Langfuse is possible if that becomes a problem.

## Backend: one small server function, nothing stored (7 Nov 2026)

Almost everything runs in the browser. The server only holds the AI API key and passes requests to the model.

- **Why:** an API key in browser code can be copied by anyone who opens the page.
- **No database, no file storage, no accounts in the MVP.** Drafts are saved in the browser (IndexedDB). The server keeps nothing.
- **Trade-off:** a draft can't be resumed on another device. Long-term memory (corrections, people and places) will need a database later.
- **Access:** an invite code for testers, so the public URL can't use up the AI quota. Outside testers need the paid Gemini tier first (see "AI model"). The code is the `INVITE_CODE` setting on the server; without it, the deployed server refuses every model call. The start screen asks for it once, above the two choices, and the browser remembers it (moved there from the consent screen on 16 Nov: without a code the app is only "match by hand", and Write with Inkreel sends the answers before any consent screen). If the server later turns the saved code down, the app goes back to the start screen to ask again, keeping the writing, photos and draft.

## Photo input: plain upload from the browser (7 Nov 2026)

The user picks photos with the browser's upload button. On Android 12 and later the system photo picker shows the Google Photos library, including albums.

- **Why:** no Google sign-in, works on every device.
- **Not chosen for now:** the Google Photos Picker API. It needs OAuth, and its downloads have no location data either.
- **Images only.** Videos are skipped.
- **Verified (10 Nov 2026):** 30 trip photos picked on the owner's Android phone (Chrome, system photo picker) all kept their capture time and time-zone offset; none fell back to the file date.

## Location data is a bonus, not a requirement (7 Nov 2026)

Phone browsers usually strip GPS from uploaded photos (iPhone since iOS 16.4; Android removes it unless an app has a special permission). Google Photos' API strips it too.

- **So:** photos are ordered and stacked by capture time. Location is used only when present.
- **Confirmed (10 Nov 2026):** none of the owner's 30 photos picked in Chrome on Android had location, so in practice ordering and stacking use time alone.

## Processing in the browser (7 Nov 2026)

Before anything is sent anywhere, the browser:

1. Reads EXIF (capture time, time-zone offset, GPS if present).
2. Sets aside screenshots and very blurry or badly exposed photos (Laplacian variance, histogram). Set-aside photos can be viewed and restored; a photo with nothing else taken within 15 minutes is never set aside.
3. Saves a working copy of each photo on the device (long edge up to 2048 px, enough for a 1080×1350 slide), plus a thumbnail. Copies sent to Gemini are made from it at 512 px (indexing) and 384 px (checking). Re-encoding drops EXIF, so no copy carries location or camera details.
4. Stacks near-identical shots (within 2 minutes and a close perceptual hash) and picks each stack's top pick (see "Each chunk gets a photo").

- **Why:** free and fast. What leaves the device is resized kept photos for indexing (after consent), and later only the few photos checked per chunk. If the on-phone model wins in Milestone 0, only those few.

## AI model: Gemini API free tier, Flash Lite for volume, Flash for judgement (7 Nov 2026; calls updated 8 Nov)

Used to index photos, write search queries, check matches and write reasons, and write lines in "help me write" and "mix".

**Which model for which call** (numbering as in `plan.md`):

| Call | Model | Why |
|---|---|---|
| 1. Index photos (images) | Gemini Embedding 2 | One request per photo; free limits fit ~100 photos a minute. |
| 2. Search queries (text) | Gemini 3.5 Flash Lite (since 16 Nov), Flash once as fallback | Planned on Flash for its judgement; in tests Flash took 25 s or more and hung under load, Lite answers in 1–2 s. See "Waiting and failures" below. |
| 3. Check and explain (small images) | Gemini 3.5 Flash Lite | A few requests per trip; confirming and naming a visible detail is the easier task. |
| 4. Help me write (text) | Gemini 3.5 Flash Lite (16 Nov), backups at 6 s and 12 s | Planned on Flash; on short answers Flash wrote the same lines 15–40 s slower (comparison in "Write with Inkreel"). |
| 5. Mix suggestions (text) | Dropped for now (see "Flow") | — |

Free-tier limits on the owner's project (AI Studio, 7 Nov 2026):

| Model | Requests/min | Tokens/min | Requests/day |
|---|---|---|---|
| Gemini 3.6 Flash | 5 | 250K | ~20 |
| Gemini 3.8 Flash | 5 | 250K | ~20 |
| Gemini 3.5 Flash Lite | 15 | 250K | ~500 |
| Gemma 4 31B | 30 | 16K | 14,400 |
| Gemini Embedding 2 | 100 | 30K | 1,000 |

- **Budget per trip:** one embedding request per kept photo (once; saved on the phone), one or two Flash requests for queries, a few Lite requests for checking, so about 10 full trips a day on Flash. Requests are queued to stay under the per-minute limits and retried on a rate-limit error.
- **If Flash's daily quota runs out:** the call falls back to Lite, and the trace records which model ran.
- **Model per call is a setting,** not hard-coded, behind one small interface.
- **As built (10 Nov 2026):** IDs `gemini-embedding-2` (768 dimensions, search text prefixed `task: search result | query:`; images sent one per entry, 6 per request), `gemini-3.6-flash` (thinking level low; a first test at the default took 41 s, low took 3–14 s) and `gemini-3.5-flash-lite` (thinking minimal). The search-query call falls back to Lite when Flash is rate-limited (429) or overloaded (503); a 503 happened in the first hour of testing. Searches are saved on the device by sentence text, so editing one sentence only re-runs what changed.
- **Compared in Milestone 0:** Gemini 3.8 Flash and Gemma 4 31B (`gemma-4-31b-it`) against 3.6 Flash for writing search queries (text only, so Gemma's 16K tokens/min is no obstacle and its daily limit suits prompt tuning; its JSON output is undocumented, so tested first). The embedding comparison is in "Photo selection".
- **Not chosen:** preview models (tighter limits, can be retired on two weeks' notice); Gemini 2.5 models (deprecated, redirected to newer models from 1 Dec 2026).
- **Not available:** Claude Pro doesn't include API access.

**Terms (Gemini API Additional Terms, effective 23 Mar 2026):**
- In the UK, EEA and Switzerland, the paid-service data terms apply to free use too, so prompts and replies aren't used to improve Google's products.
- **Free tier is for the owner's own testing only.** The terms allow only Paid Services for an app made available to users in the UK, EEA or Switzerland. Before anyone else gets the invite link, move to a Cloud project with billing on. Gemma appears to be free-only on the Gemini API, so for outside users it would need another host (its weights are open, Apache 2.0).
- **Users must be 18 or over,** and the app must not be aimed at under-18s.
- **Update 24 Dec 2026:** the owner now lives in India, so the UK/EEA rule above no longer covers the owner's free use: free-tier prompts and replies may be used to improve Google's products and seen by human reviewers. The owner chose to stay on the free tier. Public access is by self-deploy with one's own key; invite codes from the owner go only to people told this, and not to people in the UK, EEA or Switzerland.

## Output: carousel + one caption, then text on images (7 Nov 2026; updated 13 Nov)

- **The user chooses where their words go:** in the caption, or on the images. Same matches either way.
- **First:** an ordered set of photos plus one caption. Instagram allows one caption per carousel (up to 20 slides).
- **The caption is the writing exactly as written** (13 Nov), line breaks and blank lines included, not the cards joined with blank lines. Joining cards changed the shape of the owner's poem (a blank line appeared inside a couplet).
- **Caption only for the MVP** (13 Nov): with words in the caption, the line-to-photo pairing shows only through the order of the slides, so matching's visible job is choosing which photos and their order. The app says so on the review and preview screens ("The photos go in this order, and your words go in the caption"). Text on images is the next feature to consider, decided after the owner's first real posts.
- **Next:** an optional "text on images" toggle with one fixed style (bottom of the image, soft gradient, one font that shrinks to fit). Slides drawn in the browser with canvas.
- **Rule:** the user's words are never shortened to fit. A card whose text is too long for an image is offered for splitting at a sentence break.
- **Sharing:** the phone's share sheet (Web Share API) or download. Posting to Instagram stays manual. The button is "Share", not "Share to Instagram" (13 Nov): the share sheet lists every app, and people also post to WhatsApp and other apps. The caption is copied in the same tap; a short guide covers pasting it in Instagram. Download is a text link, and Copy sits on the caption.
- **Later:** single photo + caption, reels.

## Weak photos are set aside before matching (16 Nov 2026)

Asked for by the owner: matching should only choose from photos worth posting. Until now the only quality measure was sharpness, used to pick a stack's top pick.

- **Set aside, in the browser, before stacking and indexing:** blurry (sharpness, the variance of the Laplacian at 256 px, under 30); nearly black (95% or more of the photo very dark, so a night photo with any lit area stays); washed out (90% or more nearly white); screenshots (the name says so, or a PNG with no camera time).
- **Nothing is deleted.** The photos screen says how many were set aside and shows them with the reason; tapping one brings it back, and it is never set aside again.
- **With 10 photos or fewer, nothing is set aside:** the user picked them on purpose. Everything is never set aside either.
- **Cautious starting values:** only the obviously bad. On the owner's first trip the sharpest photo scored 3,274 and the softest 308, so 30 leaves room; tune on real photos (the test record lists what was set aside and each photo's numbers).
- **Not done:** a general "looks good" score for ties between close matches (see Open).

## Waiting and failures in matching (16 Nov 2026)

On the owner's phone test matching took almost 10 minutes. The search call failed (Google's "high demand" answer, 503, on both Flash and Lite), the browser retried it with long waits, and the phone paused the page when its screen went off. Direct calls the same evening: Flash failed or hung for 60 s; about 4 in 10 Lite requests got "high demand" within 2 s, whatever the settings, and the rest answered in 1–2 s.

- **Lite writes the searches, with backup requests** (updated 16 Nov evening): the same request is sent again if there's no answer after 4 s and 8 s, or at once after a "busy" answer; the first good answer wins; after 20 s the sentences alone are searched. Flash is no longer tried here (it hung as well). On a later test a single Lite request hung for 12 s and Flash for 20 s, so retrying only on "busy" wasn't enough. The browser sends the search request once, and once more only if the connection dropped.
- **Checking is part of matching** (16 Nov evening): the check that confirms each photo and writes its reason runs as the last stage of the progress bar ("Checking each match · 1 of 3"), with the same backup requests (resent at 8 s and 16 s, 30 s limit; reason calls hung 36–40 s in the owner's test). The matches screen opens with the reasons shown and any rejected photo already replaced; after 15 s it opens anyway and late reasons appear when they arrive, with no placeholder text. A check already on its way is never asked for twice.
- **The sentence itself is always one of the searches,** with the AI's readings added; the best match counts. On the owner's test, a run that fell back to the plain sentences gave good matches, while Lite's readings alone gave worse ones ("bright moon in the sky" for "trippy lights"). The readings can now only add matches. Readings on Lite are looser; check them in the owner's next tests.
- **"Busy" is retried on the server** after 1 s and 2 s (three attempts per call), not by the browser with long waits.
- **Nothing can hang:** every browser request stops after 65 s; every model call has a time limit (searches 12 s on Lite, check 40 s); the browser makes one search request and waits at most 20 s before any retry.
- **Photos and searches run at the same time** after consent.
- **The screen is kept on** during matching (screen wake lock). This stops it dimming by itself, not the user pressing the power button; the screen asks to stay open.
- **Matching by hand while matching runs:** the run is abandoned, so a late result never replaces what the user picked.
- **The wait follows the 0.1 / 1 / 10 second rule:** the button answers at once; one progress bar that jumps as real steps finish and creeps on between them (slowing near the end, never reaching it early), with one line under it: the current step ("Looking at your photos · 12 of 29") and "about 6 s left", or "almost there", or "Google's AI is busy, trying again in 3 s". No "taking longer than usual" message and no "Match by hand" during matching (the owner found both unhelpful); by hand stays on the consent screen and when matching fails.
- **Photo indexing has backup requests too** (17 Nov): one embedding request hung until the 60 s server limit in the owner's test, while others answer in 0.3–0.7 s. Backups at 5 s and 10 s, failed after 20 s.
- **Every call is logged** on the server (`[gemini] queries gemini-3.5-flash-lite ok 1299ms attempt 1`, `[api] /api/queries 200 1307ms`), and the test record has each stage's time, so a slow run can be traced.

## Tester mode and error reports (13 Nov 2026)

Testing by screenshot was slow, and the server never sees photo problems because photos are opened on the phone.

- **Error reports:** when photos can't be opened, the photos screen sends a short report to `/api/report` (browser, file types, sizes, which step failed, the errors; no photos or file names), written to Vercel's runtime log as `[photo-report]`. The screen says a report was sent. It is sent before consent, which is acceptable only because it holds no content; revisit before testers other than the owner (opt-in, or fold into Langfuse).
- **Tester mode:** off by default; opening the app once with `?tester=1` turns it on for that phone (`?tester=0` turns it off). It shows engineering details that ordinary users don't see: the photo details panel, the browser's error text, "what Inkreel looked for", search fallbacks and the "Download test record" link. In tester mode the test record is also sent to the server log (`/api/record`, invite code required, after consent) each time a different post reaches the preview, in numbered pieces of 3,500 characters (`[test-record <id> n/m]`).
- **Reading the log:** Vercel's free plan keeps runtime logs for about 30 minutes, so records are read soon after a test (`npx vercel@65.15.0 logs` from `web/`, signed in on the owner's Mac).

## Licence: MIT with the Commons Clause (17 Nov 2026)

`LICENSE` at the repo root: the MIT licence with the Commons Clause condition. Anyone may use, copy and modify Inkreel if they keep the copyright and licence notice, but may not sell it, or a paid product or service whose value comes entirely or mainly from it. Source-available, not open source.

- **Why:** the owner wants attribution required and no one else selling Inkreel, while keeping the right to sell or relicense it.
- **Not chosen:** plain MIT (allows commercial use); PolyForm Noncommercial 1.0.0 (bans all commercial use; the owner preferred MIT's familiarity). The Commons Clause allows a larger paid product that includes Inkreel, as long as Inkreel isn't its main value.

## Open

- **Where photo embeddings run:** Gemini Embedding 2 (chosen to build first) or an on-phone model; decided by the Milestone 0 comparison (see "Photo selection").
- **Scoring weights:** how much the time hint counts against the photo score, and the score below which a match is marked weak; tuned on real trips.
- **Stack and "Around then" values:** the 2-minute window and similarity threshold for stacks; the 15-minute window for "Around then".
- **Optional aesthetic score** for choosing a stack's top pick and breaking ties between close matches (LAION aesthetic predictor, NIMA, MUSIQ).
- **How to measure matching quality:** not decided. For now, how often users change a photo (every change is in the session log and test record) and what they say. The fuller comparison against the owner's own picks (Milestone 0) is still planned.
- **Flash or Lite for the search call:** Lite since 16 Nov (Flash failed or hung under load; Lite answers in 1–2 s). The owner hasn't chosen; Lite's looser readings are to be judged in the next tests.
