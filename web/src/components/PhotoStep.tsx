"use client";

import { useState } from "react";
import { defaultTarget, targetBounds, type FlowAction, type FlowState } from "@/lib/flow/flow";
import { copyFiles, isPhoto, type CopiedFile } from "@/lib/photos/files";
import { formatDay } from "@/lib/photos/format";
import { ISSUE_LABEL, photoIssue, setAsideWeak } from "@/lib/photos/quality";
import { buildStacks, sortByTime } from "@/lib/photos/stacks";
import type { PhotoFailure } from "@/lib/photos/prepare";
import type { PhotoRecord } from "@/lib/photos/types";
import { deletePhotos, putPhoto } from "@/lib/store/db";
import { sendPhotoReport } from "@/lib/report";
import { logEvent } from "@/lib/store/events";
import { forgetPhotoUrls, Photo } from "./Photo";
import { StepBar } from "./StepBar";
import { TestRecordLink } from "./TestRecordLink";
import { useTester } from "./Tester";

const SHOWN = 60;

type Status =
  | { kind: "idle" }
  | { kind: "reading"; done: number; total: number }
  | { kind: "done"; videos: number; failures: PhotoFailure[]; repeats: number }
  | { kind: "error"; message: string; detail: string };

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const REPORT_NOTE = "A short error report was sent so this can be fixed. It has no photos or file names.";

export function PhotoStep({ state, dispatch }: { state: FlowState; dispatch: (a: FlowAction) => void }) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const tester = useTester();
  const photos = state.photos;
  const reading = status.kind === "reading";

  async function onPick(list: FileList | null, replace: boolean) {
    if (!list || list.length === 0 || reading) return;
    const all = Array.from(list);
    const images = all.filter(isPhoto);
    // Photos set aside earlier are judged again with the new ones.
    const before = [...photos, ...state.setAside];
    const existing = replace ? [] : before;
    const seen = new Set(existing.map((p) => `${p.fileName}|${p.takenAt}`));
    setStatus({ kind: "reading", done: 0, total: images.length });

    const added: PhotoRecord[] = [];
    const failures: PhotoFailure[] = [];
    // Timings for the report, to tell whether access ran out after a time, or with the page hidden.
    const start = performance.now();
    const since = () => Math.round(performance.now() - start);
    let copied = 0;
    let copiedOnRetry = 0;
    let copyMs = 0;
    let firstFailMs: number | undefined;
    let hidden = document.hidden;
    const onVisibility = () => {
      if (document.hidden) hidden = true;
    };
    document.addEventListener("visibilitychange", onVisibility);
    const fail = (failure: PhotoFailure) => {
      firstFailMs ??= since();
      failures.push(failure);
    };
    // What failed goes to the server log (no photos or file names), so it can be fixed without a screenshot.
    const report = (error?: string) =>
      sendPhotoReport({
        picked: images.length,
        added: added.length,
        copied,
        copiedOnRetry,
        copyMs,
        firstFailMs,
        hidden,
        error,
        failures: failures.map(({ type, format, sizeMB, reason }) => ({ type, format, sizeMB, reason })),
      });
    try {
      // Loaded on first use: keeps the EXIF reader and canvas code out of the first page load.
      // Started now, but the photos are copied first: some phones withdraw access to picked
      // photos a few seconds in, before decoding would reach the later ones.
      const loading = import("@/lib/photos/prepare");
      const copies: (CopiedFile | undefined)[] = await copyFiles(images);
      copied = copies.filter((c) => c?.copied).length;
      copiedOnRetry = copies.filter((c) => c?.onRetry).length;
      copyMs = since();
      const { preparePhoto } = await loading;
      let repeats = 0;
      let done = 0;
      let next = 0;
      const worker = async () => {
        while (next < copies.length) {
          const i = next++;
          const copy = copies[i]!;
          copies[i] = undefined; // let the copy go once its photo is prepared
          const file = copy.file;
          const id = `p${crypto.randomUUID().slice(0, 8)}`;
          const result = await preparePhoto(file, id);
          if (!result.ok) {
            const { failure } = result;
            fail(copy.copied ? failure : { ...failure, reason: `copying · ${copy.error} | ${failure.reason}` });
          } else {
            const prepared = result.photo;
            const key = `${prepared.record.fileName}|${prepared.record.takenAt}`;
            if (seen.has(key)) repeats++;
            else {
              try {
                await putPhoto({ id, ...prepared });
                seen.add(key);
                added.push(prepared.record);
              } catch (e) {
                if (e instanceof Error && e.name === "QuotaExceededError") throw e;
                fail({
                  fileName: file.name,
                  type: file.type || "(none)",
                  format: "unknown",
                  sizeMB: Math.round(file.size / 100_000) / 10,
                  reason: `saving · ${e instanceof Error ? `${e.name}: ${e.message}` : String(e)}`,
                });
              }
            }
          }
          setStatus({ kind: "reading", done: ++done, total: images.length });
        }
      };
      // Two at a time: full-size photos are decoded in memory, and phones run out with more.
      await Promise.all(Array.from({ length: Math.min(2, copies.length) }, worker));
      // Kept in the session log, so the test record shows why photos were left out.
      if (failures.length) {
        logEvent({ at: new Date().toISOString(), action: "photosFailed", detail: { count: failures.length, failures } });
        report();
      }

      if (replace && before.length) {
        forgetPhotoUrls();
        await deletePhotos(before.map((p) => p.id));
      }
      const { use, setAside } = setAsideWeak(sortByTime([...existing, ...added]));
      dispatch({ type: "setPhotos", photos: use, stacks: buildStacks(use), setAside });
      setStatus({ kind: "done", videos: all.length - images.length, failures, repeats });
    } catch (e) {
      const detail = e instanceof Error ? `${e.name}: ${e.message}`.slice(0, 400) : String(e).slice(0, 400);
      logEvent({ at: new Date().toISOString(), action: "photosError", detail: { error: detail } });
      report(detail);
      setStatus({
        kind: "error",
        message:
          e instanceof Error && e.name === "QuotaExceededError"
            ? "This device is out of space for more photos. Try fewer photos."
            : "Something went wrong reading those photos. Try again.",
        detail,
      });
    } finally {
      document.removeEventListener("visibilitychange", onVisibility);
    }
  }

  const byFileDate = photos.filter((p) => p.timeSource === "file").length;
  const bounds = targetBounds(state);
  const count = Math.min(Math.max(state.target ?? defaultTarget(state), bounds.min), bounds.max);
  const shots = state.stacks.length;
  const first = photos[0];
  const last = photos[photos.length - 1];
  const span = first && last ? (formatDay(first) === formatDay(last) ? formatDay(first) : `${formatDay(first)} to ${formatDay(last)}`) : "";

  return (
    <>
      <StepBar current={1} />
      <h1>Now, the photos</h1>
      <p className="lede">
        Add just the photos you want in your post, or add more and choose how many to keep. Inkreel picks the ones
        that best fit your writing.
      </p>
      <p className="muted small">Your photos stay on your phone until you say so on the next screen.</p>

      <section className="photo-step">
        <div className="row">
          <PickButton label={photos.length ? "Add more photos" : "Choose photos"} disabled={reading} onPick={(f) => onPick(f, false)} />
          {photos.length > 0 && (
            <PickButton label="Choose again" secondary disabled={reading} onPick={(f) => onPick(f, true)} />
          )}
        </div>

        {status.kind === "reading" && (
          <div className="card" aria-live="polite">
            <p>
              Getting your photos ready… {status.done} of {status.total}
            </p>
            <div className="progress">
              <div style={{ width: `${status.total ? (100 * status.done) / status.total : 0}%` }} />
            </div>
          </div>
        )}
        {status.kind === "error" && (
          <>
            <div className="warn">
              <p>{status.message}</p>
              <p className="small">{REPORT_NOTE}</p>
              {tester && (
                <details>
                  <summary>Details</summary>
                  <p className="small failures">{status.detail}</p>
                </details>
              )}
            </div>
            {tester && <TestRecordLink state={state} />}
          </>
        )}
        {status.kind === "done" && status.failures.length > 0 && (
          <>
            <Failures failures={status.failures} onPick={(f) => onPick(f, false)} />
            {tester && <TestRecordLink state={state} />}
          </>
        )}
        {status.kind === "done" && photos.length === 0 && (
          <p className="warn">None of those could be used. Inkreel works with photos for now, not videos.</p>
        )}

        {photos.length > 0 && !reading && (
          <>
            <div className="card">
              <p className="summary">
                {plural(photos.length, "photo", "photos")}
                {span && <span className="muted"> · {span}</span>}
              </p>
              {byFileDate > 0 && (
                <p className="warn">
                  {plural(byFileDate, "photo has", "photos have")} no time saved, so Inkreel can’t tell when{" "}
                  {byFileDate === 1 ? "it was" : "they were"} taken. Marked “no time” below.
                </p>
              )}
              {status.kind === "done" && status.repeats > 0 && (
                <p className="muted small">{plural(status.repeats, "photo was", "photos were")} already added.</p>
              )}
              {status.kind === "done" && status.videos > 0 && (
                <p className="muted small">
                  {plural(status.videos, "video was", "videos were")} left out. Inkreel works with photos for now.
                </p>
              )}
              {state.setAside.length > 0 && (
                <details className="set-aside">
                  <summary className="small">
                    {plural(state.setAside.length, "photo", "photos")} set aside as blurry, too dark or a screenshot.
                    Inkreel won’t pick {state.setAside.length === 1 ? "it" : "them"}. View
                  </summary>
                  <p className="small muted">Tap a photo to use it after all.</p>
                  <div className="thumbs pick">
                    {state.setAside.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className="thumb"
                        aria-label={`Use this photo (${ISSUE_LABEL[photoIssue(p) ?? "blurry"]})`}
                        onClick={() => dispatch({ type: "usePhoto", photoId: p.id })}
                      >
                        <Photo id={p.id} />
                        <span className="flag">{ISSUE_LABEL[photoIssue(p) ?? "blurry"]}</span>
                      </button>
                    ))}
                  </div>
                </details>
              )}
              {tester && (
                <details>
                  <summary className="small">Photo details</summary>
                  <dl className="stats">
                    <Stat label="Time saved in photo" value={photos.length - byFileDate} />
                    <Stat label="Placed by file date" value={byFileDate} />
                    <Stat label="Time zone saved" value={photos.filter((p) => p.offsetMinutes !== null).length} />
                    <Stat label="Location saved" value={photos.filter((p) => p.gps !== null).length} />
                    <Stat label="Distinct shots" value={state.stacks.length} />
                  </dl>
                </details>
              )}
            </div>

            <div className="thumbs">
              {photos.slice(0, SHOWN).map((p) => (
                <div key={p.id} className="thumb">
                  <Photo id={p.id} />
                  {p.timeSource === "file" && <span className="flag">no time</span>}
                </div>
              ))}
              {photos.length > SHOWN && <div className="thumb">+{photos.length - SHOWN}</div>}
            </div>

            <div className="card next">
              <strong id="photo-count">How many photos in your post?</strong>
              <div className="row stepper" role="group" aria-labelledby="photo-count">
                <button
                  type="button"
                  className="secondary small-button"
                  aria-label="Fewer photos"
                  disabled={count <= bounds.min}
                  onClick={() => dispatch({ type: "setTarget", target: count - 1 })}
                >
                  −
                </button>
                <span className="count" aria-live="polite">
                  {count}
                </span>
                <button
                  type="button"
                  className="secondary small-button"
                  aria-label="More photos"
                  disabled={count >= bounds.max}
                  onClick={() => dispatch({ type: "setTarget", target: count + 1 })}
                >
                  +
                </button>
              </div>
              <p className="small">
                {count >= shots
                  ? shots === photos.length
                    ? "All of them. Inkreel puts them in the order of your writing and says why each one fits."
                    : "One of each shot (near-identical ones count once). Inkreel puts them in the order of your writing and says why each one fits."
                  : `Inkreel picks the ${count} that best fit your writing, each with a short reason.`}{" "}
                You can change this after matching.
              </p>
              {count >= bounds.max && bounds.max < shots && (
                <p className="small muted">Instagram allows 20 photos in a post.</p>
              )}
            </div>
          </>
        )}
      </section>

      <div className="row actions">
        <button type="button" className="secondary" onClick={() => dispatch({ type: "goTo", step: state.mode === "help" ? "draft" : "words" })}>
          Back to your words
        </button>
        <button
          type="button"
          disabled={photos.length === 0 || reading}
          onClick={() => dispatch({ type: "goTo", step: state.cards.length ? "review" : "consent" })}
        >
          {state.cards.length ? "Next: your matches" : "Next: find matches"}
        </button>
      </div>
    </>
  );
}

function PickButton({
  label,
  secondary,
  disabled,
  onPick,
}: {
  label: string;
  secondary?: boolean;
  disabled?: boolean;
  onPick: (files: FileList | null) => Promise<void> | void;
}) {
  return (
    <label className={`button${secondary ? " secondary" : ""}${disabled ? " disabled" : ""}`}>
      {label}
      <input
        className="visually-hidden"
        type="file"
        accept="image/*"
        multiple
        // Not disabled while photos are read (the label blocks taps instead): changing the picker
        // mid-read is the other thing that could make Android withdraw access to the files.
        tabIndex={disabled ? -1 : undefined}
        onChange={(e) => {
          const input = e.target;
          // The picker is cleared (so the same photos can be picked again) only after every file
          // has been read: clearing it earlier makes Android withdraw access to the files.
          void Promise.resolve(onPick(input.files)).finally(() => {
            input.value = "";
          });
        }}
      />
    </label>
  );
}

/** The phone refused to hand the file over (it can work when picked again), as opposed to a photo the browser can't open. */
const refused = (f: PhotoFailure) => /NotReadableError/.test(f.reason);

/** What couldn't be opened and why, so the cause is visible (and can be sent with feedback). */
function Failures({ failures, onPick }: { failures: PhotoFailure[]; onPick: (files: FileList | null) => Promise<void> }) {
  const tester = useTester();
  const notReady = failures.filter(refused).length;
  const heic = failures.filter((f) => !refused(f) && f.format === "heic").length;
  const other = failures.length - notReady;
  return (
    <div className="warn">
      {notReady > 0 && (
        <>
          <p>
            {plural(notReady, "photo wasn’t", "photos weren’t")} ready yet, so {notReady === 1 ? "it was" : "they were"}{" "}
            left out. This happens with photos still arriving from the cloud, and picking them again usually works.
          </p>
          <PickButton label="Pick them again" onPick={onPick} />
          <p className="small">Pick the same photos as before: the ones already added are skipped.</p>
        </>
      )}
      {other > 0 && (
        <p>
          {plural(other, "photo", "photos")} couldn’t be opened in this browser, so {other === 1 ? "it was" : "they were"}{" "}
          left out.
          {heic > 0 &&
            ` ${heic === other ? (heic === 1 ? "It’s" : "They’re all") : `${heic} are`} HEIC photos, which this browser can’t open yet.`}
        </p>
      )}
      <p className="small">{REPORT_NOTE}</p>
      {tester && (
        <details>
          <summary>Details</summary>
          <ul className="small failures">
            {failures.slice(0, 40).map((f, i) => (
              <li key={`${f.fileName}-${i}`}>
                {f.fileName} · {f.format.toUpperCase()} (labelled {f.type}) · {f.sizeMB} MB · {f.reason}
              </li>
            ))}
            {failures.length > 40 && <li>…and {failures.length - 40} more</li>}
          </ul>
        </details>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
