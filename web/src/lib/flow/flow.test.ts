import { describe, expect, it } from "vitest";
import type { PhotoRecord } from "@/lib/photos/types";
import type { DraftLine } from "@/lib/words/draft";
import {
  canGoTo,
  captionOf,
  postCaption,
  cardPhotoIds,
  cardText,
  defaultTarget,
  flowReducer,
  initialFlow,
  photoEstimate,
  proposeCards,
  slidesOf,
  stanzaBreaks,
  usesEveryPhoto,
  verdictKey,
  type FlowAction,
  type FlowState,
  type MatchData,
} from "./flow";

const run = (...actions: FlowAction[]): FlowState => actions.reduce(flowReducer, initialFlow);

const POEM = "the river\nat dusk\nnothing moved\n\nnot even us. Then bells.";

const photo = (id: string): PhotoRecord => ({
  id,
  fileName: `${id}.jpg`,
  mimeType: "image/jpeg",
  takenAt: 0,
  timeSource: "exif",
  localTime: "2026-03-12T09:00:00",
  offsetMinutes: 0,
  gps: null,
  width: 4000,
  height: 3000,
  hash: "0000000000000000",
  sharpness: 1,
});

/** Writing, three photos in three stacks, and a match where s1–s3 fit p1 and s4–s5 fit p2. */
function matchedState(): FlowState {
  const s = run(
    { type: "chooseMode", mode: "own" },
    { type: "setText", text: POEM },
    {
      type: "setPhotos",
      photos: [photo("p1"), photo("p2"), photo("p3")],
      stacks: ["p1", "p2", "p3"].map((id, i) => ({ id: `k${i + 1}`, photoIds: [id], topPick: id })),
    },
  );
  const match: MatchData = {
    sentenceIds: s.sentences.map((x) => x.id),
    candidates: ["p1", "p2", "p3"].map((photoId, i) => ({ photoId, stackId: `k${i + 1}` })),
    scores: [
      [0.6, 0.2, 0.1],
      [0.6, 0.2, 0.1],
      [0.6, 0.2, 0.1],
      [0.2, 0.6, 0.1],
      [0.2, 0.6, 0.1],
    ],
    lookedFor: {},
    verdicts: {},
    byHand: false,
    fixed: {},
    notes: [],
  };
  return flowReducer(s, { type: "matched", match, cards: proposeCards(match, 2), target: 2 });
}

describe("words", () => {
  it("starts on the start screen and opens the words step for 'I have writing'", () => {
    expect(initialFlow.step).toBe("start");
    expect(run({ type: "chooseMode", mode: "own" }).step).toBe("words");
  });

  it("keeps the text exactly as typed and records where each sentence sits in it", () => {
    const text = "The fort at sunrise. Nobody there.\n\nLost in the market.";
    const s = run({ type: "setText", text });
    expect(s.text).toBe(text);
    expect(s.words).toBe(10);
    expect(s.sentences.map((x) => [x.id, x.text, x.source])).toEqual([
      ["s1", "The fort at sunrise.", "user"],
      ["s2", "Nobody there.", "user"],
      ["s3", "Lost in the market.", "user"],
    ]);
    for (const x of s.sentences) expect(text.slice(x.start, x.end)).toBe(x.text);
  });

  it("won't go to photos without any writing, or to matching without photos", () => {
    expect(run({ type: "chooseMode", mode: "own" }, { type: "goTo", step: "photos" }).step).toBe("words");
    const written = run({ type: "chooseMode", mode: "own" }, { type: "setText", text: "A" });
    expect(flowReducer(written, { type: "goTo", step: "photos" }).step).toBe("photos");
    expect(flowReducer(written, { type: "goTo", step: "consent" }).step).toBe("words");
  });
});

describe("photo estimate", () => {
  it("estimates from the writing and caps at the number of stacks", () => {
    const s = run({ type: "setText", text: "the river\nat dusk\nnothing moved\nnot even us\nthen bells\nthen home" });
    expect(photoEstimate(s)).toMatchObject({ min: 2, max: 3 });
    const one = flowReducer(s, { type: "setPhotos", photos: [photo("p1")], stacks: [{ id: "k1", photoIds: ["p1"], topPick: "p1" }] });
    expect(photoEstimate(one)).toMatchObject({ min: 1, max: 1 });
  });

  it("is empty before anything is written", () => {
    expect(photoEstimate(initialFlow)).toBeNull();
  });
});

describe("matching and review", () => {
  it("opens the review with chunks that give back the exact words, line breaks included", () => {
    const s = matchedState();
    expect(s.step).toBe("review");
    expect(s.cards.map((c) => c.photoId)).toEqual(["p1", "p2"]);
    expect(cardText(s, s.cards[0]!)).toBe("the river\nat dusk\nnothing moved");
    expect(cardText(s, s.cards[1]!)).toBe("not even us. Then bells.");
    expect(captionOf(s)).toBe("the river\nat dusk\nnothing moved\n\nnot even us. Then bells.");
  });

  it("swaps a photo, marks it as the user's choice, and undoes", () => {
    const s = flowReducer(matchedState(), { type: "swap", cardId: "c1", photoId: "p3" });
    expect(s.cards[0]).toMatchObject({ photoId: "p3", status: "swapped" });
    expect(s.cards[0]!.alternatives[0]).toBe("p1");
    expect(flowReducer(s, { type: "undo" }).cards[0]).toMatchObject({ photoId: "p1", status: "suggested" });
  });

  it("trades photos when the chosen one is already in another slide, so no shot repeats", () => {
    const s = flowReducer(matchedState(), { type: "swap", cardId: "c1", photoId: "p2" });
    expect(s.cards.map((c) => c.photoId)).toEqual(["p2", "p1"]);
    expect(s.cards.every((c) => c.status === "swapped")).toBe(true);
    expect(flowReducer(s, { type: "undo" }).cards.map((c) => c.photoId)).toEqual(["p1", "p2"]);
  });

  it("moves a sentence to the next card and marks both to check", () => {
    const s = flowReducer(matchedState(), { type: "moveSentence", cardId: "c1", to: "next" });
    expect(s.cards.map((c) => c.sentenceIds)).toEqual([
      ["s1", "s2"],
      ["s3", "s4", "s5"],
    ]);
    expect(s.cards.every((c) => c.textChanged)).toBe(true);
  });

  it("removes a card whose last sentence moves away", () => {
    let s = matchedState();
    s = flowReducer(s, { type: "moveSentence", cardId: "c2", to: "previous" });
    s = flowReducer(s, { type: "moveSentence", cardId: "c2", to: "previous" });
    expect(s.cards).toHaveLength(1);
    expect(captionOf(s)).toBe(POEM);
  });

  it("re-chunks for fewer or more photos, keeping a swapped card with the same sentences", () => {
    let s = flowReducer(matchedState(), { type: "swap", cardId: "c2", photoId: "p3" });
    s = flowReducer(s, { type: "setTarget", target: 1 });
    expect(s.cards).toHaveLength(1);
    s = flowReducer(s, { type: "setTarget", target: 2 });
    expect(s.cards[1]).toMatchObject({ photoId: "p3", status: "swapped" });
  });

  it("replaces a suggested photo the check says doesn't fit with an alternative that does", () => {
    const s = matchedState();
    const card = s.cards[0]!;
    const alt = card.alternatives[0]!;
    const next = flowReducer(s, {
      type: "verdicts",
      verdicts: {
        [verdictKey(card.sentenceIds, card.photoId!)]: { fits: false, reason: "a busy market" },
        [verdictKey(card.sentenceIds, alt)]: { fits: true, reason: "still water at dusk" },
      },
    });
    expect(next.cards[0]!.photoId).toBe(alt);
  });

  it("clears the matches when the writing changes, but not when it's the same", () => {
    const s = matchedState();
    expect(flowReducer(s, { type: "setText", text: POEM }).cards).toHaveLength(2);
    expect(flowReducer(s, { type: "setText", text: POEM + " More." }).cards).toHaveLength(0);
  });
});

describe("stanzas and the photo count", () => {
  const withPhotos = (n: number) =>
    run(
      { type: "chooseMode", mode: "own" },
      { type: "setText", text: POEM },
      {
        type: "setPhotos",
        photos: Array.from({ length: n }, (_, i) => photo(`p${i + 1}`)),
        stacks: Array.from({ length: n }, (_, i) => ({ id: `k${i + 1}`, photoIds: [`p${i + 1}`], topPick: `p${i + 1}` })),
      },
    );

  it("finds the blank lines between stanzas", () => {
    expect(stanzaBreaks(withPhotos(1))).toEqual([false, false, true, false]);
  });

  it("uses every photo when there are no more than the writing needs", () => {
    // The poem fits 2–3 photos.
    expect(usesEveryPhoto(withPhotos(3))).toBe(true);
    expect(defaultTarget(withPhotos(3))).toBe(3);
  });

  it("starts with every photo when up to ten were added, however short the writing", () => {
    expect(usesEveryPhoto(withPhotos(10))).toBe(true);
    expect(defaultTarget(withPhotos(10))).toBe(10);
  });

  it("otherwise aims for one photo per stanza", () => {
    expect(usesEveryPhoto(withPhotos(30))).toBe(false);
    expect(defaultTarget(withPhotos(30))).toBe(2);
  });

  it("keeps a photo count chosen before matching, also when photos are added", () => {
    let s = flowReducer(withPhotos(10), { type: "setTarget", target: 4 });
    expect(s.target).toBe(4);
    s = flowReducer(s, { type: "setPhotos", photos: s.photos, stacks: s.stacks });
    expect(s.target).toBe(4);
  });

  it("keeps the caption exactly as written, whatever the parts", () => {
    const s = flowReducer(matchedState(), { type: "moveSentence", cardId: "c1", to: "next" });
    expect(captionOf(s)).toBe(POEM);
  });
});

describe("more photos than parts", () => {
  /** One line of writing and four photos; p1 fits best, then p3, p2, p4. */
  function oneLine(): FlowState {
    const ids = ["p1", "p2", "p3", "p4"];
    const s = run(
      { type: "chooseMode", mode: "own" },
      { type: "setText", text: "Best weekend ever" },
      {
        type: "setPhotos",
        photos: ids.map((id, i) => ({ ...photo(id), takenAt: i })),
        stacks: ids.map((id, i) => ({ id: `k${i + 1}`, photoIds: [id], topPick: id })),
      },
    );
    const match: MatchData = {
      sentenceIds: ["s1"],
      candidates: ids.map((photoId, i) => ({ photoId, stackId: `k${i + 1}` })),
      scores: [[0.6, 0.4, 0.5, 0.3]],
      lookedFor: {},
      verdicts: {},
      byHand: false,
      fixed: {},
      notes: [],
    };
    return flowReducer(s, { type: "matched", match, cards: proposeCards(match, 3), target: 3 });
  }

  it("gives one part several photos, best fits first, shown in the order taken", () => {
    const s = oneLine();
    expect(s.cards).toHaveLength(1);
    expect(cardPhotoIds(s.cards[0]!)).toEqual(["p1", "p3", "p2"]);
    expect(slidesOf(s).map((x) => x.photoId)).toEqual(["p1", "p2", "p3"]);
  });

  it("spreads extra photos across parts instead of piling them on one", () => {
    // Two lines, four photos. p3 fits line 1 a little better (0.54 against 0.52), but line 1
    // already has two photos by then, so it goes to line 2.
    const match: MatchData = {
      sentenceIds: ["s1", "s2"],
      candidates: ["p1", "p2", "p3", "p4"].map((photoId, i) => ({ photoId, stackId: `k${i + 1}` })),
      scores: [
        [0.6, 0.55, 0.54, 0.1],
        [0.1, 0.2, 0.52, 0.56],
      ],
      lookedFor: {},
      verdicts: {},
      byHand: false,
      fixed: {},
      notes: [],
    };
    expect(proposeCards(match, 4).map(cardPhotoIds)).toEqual([
      ["p1", "p2"],
      ["p4", "p3"],
    ]);
  });

  it("doesn't suggest a near-identical shot as a part's extra photo", () => {
    // Recorded on a phone: two stall shots a few seconds apart, separate stacks, one scene.
    // One line, three photos wanted: the twin (p2) is left out while another scene is free.
    const match: MatchData = {
      sentenceIds: ["s1"],
      candidates: [
        { photoId: "p1", stackId: "k1", scene: "k1" },
        { photoId: "p2", stackId: "k2", scene: "k1" },
        { photoId: "p3", stackId: "k3", scene: "k3" },
        { photoId: "p4", stackId: "k4", scene: "k4" },
      ],
      scores: [[0.6, 0.59, 0.5, 0.4]],
      lookedFor: {},
      verdicts: {},
      byHand: false,
      fixed: {},
      notes: [],
    };
    expect(cardPhotoIds(proposeCards(match, 3)[0]!)).toEqual(["p1", "p3", "p4"]);
    // Asking for every photo brings the twin in last.
    expect(cardPhotoIds(proposeCards(match, 4)[0]!)).toEqual(["p1", "p3", "p4", "p2"]);
  });

  it("takes a part's extra photo from another moment while there is one", () => {
    // Recorded on a phone (3 Dec): a line got two mug shots 9 s apart (17:19:53 and 17:20:02),
    // 0.886 alike, so not one scene. The second photo now comes from another moment.
    const at = (h: number, m: number, sec: number) => Date.UTC(2026, 10, 29, h, m, sec);
    const match: MatchData = {
      sentenceIds: ["s1"],
      candidates: [
        { photoId: "mug1", stackId: "k1", scene: "k1", takenAt: at(17, 19, 53) },
        { photoId: "mug2", stackId: "k2", scene: "k2", takenAt: at(17, 20, 2) },
        { photoId: "tree", stackId: "k3", scene: "k3", takenAt: at(17, 9, 50) },
      ],
      scores: [[0.62, 0.61, 0.55]],
      lookedFor: {},
      verdicts: {},
      byHand: false,
      fixed: {},
      notes: [],
    };
    expect(cardPhotoIds(proposeCards(match, 2)[0]!)).toEqual(["mug1", "tree"]);
    // Asking for every photo still brings the same-moment shot in, last.
    expect(cardPhotoIds(proposeCards(match, 3)[0]!)).toEqual(["mug1", "tree", "mug2"]);
  });

  it("changes one photo of a part, removes one, and adds one", () => {
    let s = flowReducer(oneLine(), { type: "swap", cardId: "c1", photoId: "p4", replacing: "p3" });
    expect(cardPhotoIds(s.cards[0]!)).toEqual(["p1", "p4", "p2"]);
    s = flowReducer(s, { type: "removePhoto", cardId: "c1", photoId: "p1" });
    expect(cardPhotoIds(s.cards[0]!)).toEqual(["p4", "p2"]);
    s = flowReducer(s, { type: "addPhoto", cardId: "c1", photoId: "p3" });
    expect(cardPhotoIds(s.cards[0]!)).toEqual(["p4", "p2", "p3"]);
    expect(flowReducer(s, { type: "undo" }).cards[0]!.extras).toHaveLength(1);
  });

  it("keeps the user's extra photo when asking for more photos", () => {
    let s = flowReducer(oneLine(), { type: "swap", cardId: "c1", photoId: "p4", replacing: "p3" });
    s = flowReducer(s, { type: "setTarget", target: 4 });
    expect(cardPhotoIds(s.cards[0]!)).toContain("p4");
    expect(cardPhotoIds(s.cards[0]!)).toHaveLength(4);
  });

  it("moves a joined part's photos to the part that took its words", () => {
    let s = matchedState();
    s = flowReducer(s, { type: "moveSentence", cardId: "c2", to: "previous" });
    s = flowReducer(s, { type: "moveSentence", cardId: "c2", to: "previous" });
    expect(s.cards).toHaveLength(1);
    expect(cardPhotoIds(s.cards[0]!)).toEqual(["p1", "p2"]);
  });
});

describe("set-aside photos", () => {
  it("brings a set-aside photo back, restacks, and never sets it aside again", () => {
    let s = run(
      { type: "chooseMode", mode: "own" },
      { type: "setText", text: POEM },
      {
        type: "setPhotos",
        photos: [photo("p1")],
        stacks: [{ id: "k1", photoIds: ["p1"], topPick: "p1" }],
        setAside: [{ ...photo("p2"), takenAt: 5 * 60_000, sharpness: 2 }],
      },
    );
    expect(s.setAside).toHaveLength(1);
    s = flowReducer(s, { type: "usePhoto", photoId: "p2" });
    expect(s.setAside).toEqual([]);
    expect(s.photos.map((p) => p.id)).toEqual(["p1", "p2"]);
    expect(s.photos[1]!.kept).toBe(true);
    expect(s.stacks).toHaveLength(2);
  });
});

describe("write with Inkreel", () => {
  const line = (id: string, text: string): DraftLine => ({
    id,
    text,
    section: "moment",
    quote: null,
    from: ["moment"],
    flagged: false,
    edited: false,
  });
  const drafted = () =>
    run(
      { type: "chooseMode", mode: "help" },
      { type: "setAnswer", section: "moment", text: "lost in the market" },
      { type: "setDraft", lines: [line("l1", "Lost in the market."), line("l2", "Nobody minded.")] },
    );

  it("starts on the questions, and a draft becomes the writing, marked as Inkreel's", () => {
    expect(run({ type: "chooseMode", mode: "help" }).step).toBe("words");
    const s = drafted();
    expect(s.step).toBe("draft");
    expect(s.answers.moment).toBe("lost in the market");
    expect(s.text).toBe("Lost in the market.\nNobody minded.");
    expect(s.sentences.map((x) => [x.text, x.source])).toEqual([
      ["Lost in the market.", "ai"],
      ["Nobody minded.", "ai"],
    ]);
    expect(captionOf(s)).toBe(s.text);
  });

  it("editing a line changes the writing and clears its flag; an emptied or dropped line goes", () => {
    let s = flowReducer(drafted(), { type: "editLine", lineId: "l2", text: "  Nobody   minded at all. " });
    expect(s.draft[1]).toMatchObject({ text: "Nobody minded at all.", edited: true, flagged: false });
    expect(s.text).toBe("Lost in the market.\nNobody minded at all.");
    s = flowReducer(s, { type: "editLine", lineId: "l1", text: " " });
    expect(s.draft.map((l) => l.id)).toEqual(["l2"]);
    s = flowReducer(s, { type: "dropLine", lineId: "l2" });
    expect(s.draft).toEqual([]);
    expect(s.sentences).toEqual([]);
    expect(canGoTo(s, "photos")).toBe(false);
  });

  it("keeps each mode's writing apart, so Inkreel's lines are never taken for the user's", () => {
    const own = run({ type: "chooseMode", mode: "own" }, { type: "setText", text: "My own words." });
    let s = flowReducer(own, { type: "chooseMode", mode: "help" });
    expect(s.text).toBe("");
    s = flowReducer(s, { type: "setDraft", lines: [line("l1", "Inkreel's line.")] });
    expect(s.sentences[0]!.source).toBe("ai");
    // Typing is only for own writing.
    expect(flowReducer(s, { type: "setText", text: "x" }).text).toBe("Inkreel's line.");
    s = flowReducer(s, { type: "chooseMode", mode: "own" });
    expect([s.step, s.text, s.sentences[0]!.source]).toEqual(["words", "My own words.", "user"]);
    s = flowReducer(s, { type: "chooseMode", mode: "help" });
    expect([s.step, s.text, s.sentences[0]!.source]).toEqual(["draft", "Inkreel's line.", "ai"]);
  });

  it("hashtags go at the end of the caption, only when writing with Inkreel, and can be dropped", () => {
    let s = flowReducer(drafted(), {
      type: "setDraft",
      lines: [line("l1", "Blue skies over the lake.")],
      hashtags: ["#HydePark", "#Camden"],
    });
    expect(postCaption(s)).toBe("Blue skies over the lake.\n\n#HydePark #Camden");
    // Hashtags are not part of the writing, so they're never matched to photos.
    expect(s.sentences.map((x) => x.text)).toEqual(["Blue skies over the lake."]);
    s = flowReducer(s, { type: "dropHashtag", tag: "#Camden" });
    expect(postCaption(s)).toBe("Blue skies over the lake.\n\n#HydePark");
    // A new draft brings its own hashtags (none here).
    expect(flowReducer(s, { type: "setDraft", lines: [line("l1", "Other.")] }).hashtags).toEqual([]);
    // Own writing never gets them.
    s = flowReducer(s, { type: "chooseMode", mode: "own" });
    s = flowReducer(s, { type: "setText", text: "Mine." });
    expect(postCaption(s)).toBe("Mine.");
  });

  it("a new draft clears the matches", () => {
    const s = flowReducer(drafted(), { type: "setDraft", lines: [line("l1", "Something else.")] });
    expect(s.match).toBeNull();
    expect(s.cards).toEqual([]);
  });

  it("mix isn't built, and a draft can't be set outside Write with Inkreel", () => {
    expect(run({ type: "chooseMode", mode: "mix" }).step).toBe("start");
    const own = run({ type: "chooseMode", mode: "own" });
    expect(flowReducer(own, { type: "setDraft", lines: [line("l1", "x")] }).draft).toEqual([]);
  });

  it("restores drafts saved before Write with Inkreel existed", () => {
    const old = { ...initialFlow, text: "Old.", mode: "own" } as Partial<FlowState>;
    delete old.answers;
    delete old.draft;
    delete old.ownText;
    delete old.hashtags;
    const s = flowReducer(initialFlow, { type: "restore", state: old as FlowState });
    expect(s.answers).toEqual({ moment: "", place: "", felt: "", other: "" });
    expect(s.draft).toEqual([]);
    expect(s.ownText).toBe("");
    expect(s.hashtags).toEqual([]);
  });
});
