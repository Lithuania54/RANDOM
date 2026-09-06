"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import type {
  CanonicalCommunityPlace,
  CommunityActionResult,
  CommunityHome,
  CommunityItem,
  CommunityRequest,
  CommunitySubmission,
  ModerationDetail,
  ModerationQueue,
  ProposalFields,
  ReviewTraits,
} from "./community-contract";
import { COMMUNITY_CATEGORIES, REPORT_REASONS } from "./community-contract";
import { runCommunityAction } from "./community-actions";
import { LocationPicker, type ProposalLocation } from "./location-picker";
import styles from "./community.module.css";

function newOperationId() {
  return crypto.randomUUID();
}

function useCommunityMutation() {
  const router = useRouter();
  const operation = useRef<{ fingerprint: string; id: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<CommunityActionResult | null>(null);
  async function submit(
    request: Omit<CommunityRequest, "operationId">,
    fingerprint: string,
  ) {
    const operationId =
      operation.current?.fingerprint === fingerprint
        ? operation.current.id
        : newOperationId();
    operation.current = { fingerprint, id: operationId };
    setPending(true);
    setResult(null);
    try {
      const next = await runCommunityAction({ ...request, operationId });
      setResult(next);
      if (next.status === "success") {
        operation.current = null;
        router.refresh();
      }
      return next;
    } catch {
      const failed: CommunityActionResult = {
        status: "error",
        code: "unavailable",
        message: "We could not save that change. Retry to check its status.",
      };
      setResult(failed);
      return failed;
    } finally {
      setPending(false);
    }
  }
  return { pending, result, submit };
}

function ActionStatus({ result }: { result: CommunityActionResult | null }) {
  return result ? (
    <p role="status" className={result.status === "error" ? styles.error : styles.success}>
      {result.status === "success"
        ? `Change recorded. Current state: ${result.state.replaceAll("_", " ")}.`
        : result.message}
    </p>
  ) : null;
}

export function CommunityHomeView({
  home,
  accountDisplayName,
}: {
  home: CommunityHome;
  accountDisplayName: string;
}) {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Community evidence</p>
        <h1>Contribute with care</h1>
        <p>
          Suggestions and observations are reviewed before they can inform the editorial
          record.
        </p>
        <p className={styles.memberNotice} data-protected-access="granted">
          Signed in as {accountDisplayName}.
        </p>
      </header>
      <section className={styles.grid}>
        <Link className={styles.actionCard} href="/contribute/new">
          <strong>Suggest a place</strong>
          <span>Share a mapped Vilnius lead with source links.</span>
        </Link>
        <Link className={styles.actionCard} href="/explore">
          <strong>Find a place to review</strong>
          <span>Add an experience from a durable place page.</span>
        </Link>
        {home.is_moderator ? (
          <Link className={styles.actionCard} href="/moderate">
            <strong>Open moderation</strong>
            <span>Review protected community evidence.</span>
          </Link>
        ) : null}
      </section>
      <section className={styles.section}>
        <h2>Your contributions</h2>
        {home.submissions.length || home.reviews.length || home.reports.length ? (
          <CommunityItems items={[...home.submissions, ...home.reviews, ...home.reports]} />
        ) : (
          <p className={styles.empty}>
            Nothing submitted yet. Contributions remain private until the relevant workflow
            permits visibility.
          </p>
        )}
      </section>
      <section className={styles.section}>
        <h2>Community proposals open for evidence</h2>
        {home.proposals.length ? (
          <CommunityItems items={home.proposals} />
        ) : (
          <p className={styles.empty}>
            No community proposals are currently open for confirmation or challenge.
          </p>
        )}
      </section>
    </main>
  );
}

export function CommunityItems({ items }: { items: CommunityItem[] }) {
  return (
    <ul className={styles.itemList}>
      {items.map((item) => (
        <li key={`${item.kind}-${item.id}`}>
          <CommunityItem item={item} />
        </li>
      ))}
    </ul>
  );
}

export function CommunityItem({ item }: { item: CommunityItem }) {
  if (item.kind === "submission")
    return (
      <article className={styles.item}>
        <p className={styles.eyebrow}>
          {item.submission_type === "new_place"
            ? "Suggested place"
            : "Suggested correction"}{" "}
          · {item.state}
        </p>
        <h3>
          {item.proposed_fields.name ??
            (item.target_place_id ? "Canonical place correction" : "Untitled proposal")}
        </h3>
        <p>{item.reason}</p>
        <Link href={`/contribute/proposals/${item.id}`}>Open proposal</Link>
      </article>
    );
  if (item.kind === "review")
    return (
      <article className={styles.item}>
        <p className={styles.eyebrow}>Community review · {item.state}</p>
        <h3>{item.place_name}</h3>
        <p>{item.assessment}</p>
      </article>
    );
  return (
    <article className={styles.item}>
      <p className={styles.eyebrow}>Private report · {item.state}</p>
      <p>{item.reason}</p>
    </article>
  );
}

export function SubmissionForm({
  place,
  submission,
  duplicates = [],
  duplicateCandidates = [],
}: {
  place?: CanonicalCommunityPlace;
  submission?: CommunitySubmission;
  duplicates?: {
    kind: "place" | "submission";
    id: string;
    name: string;
    distance_m: number | null;
    href: string;
  }[];
  duplicateCandidates?: {
    id: string;
    name: string;
    longitude: number | null;
    latitude: number | null;
    href: string;
  }[];
}) {
  const editing = submission ?? null;
  const formRef = useRef<HTMLFormElement>(null);
  const [location, setLocation] = useState<ProposalLocation | null>(
    editing && editing.longitude !== null && editing.latitude !== null
      ? {
          longitude: editing.longitude,
          latitude: editing.latitude,
          context: "Existing selected point",
        }
      : null,
  );
  const [proposalName, setProposalName] = useState(editing?.proposed_fields.name ?? "");
  const { pending, result, submit } = useCommunityMutation();
  const type = place ? "place_correction" : "new_place";
  const normalizedName = proposalName.trim().toLowerCase();
  const visibleDuplicates = [
    ...duplicates,
    ...duplicateCandidates
      .filter((candidate) => {
        const candidateName = candidate.name.toLowerCase();
        const similarName =
          normalizedName.length >= 3 &&
          (candidateName.includes(normalizedName) ||
            normalizedName.includes(candidateName));
        const nearby =
          location !== null &&
          candidate.longitude !== null &&
          candidate.latitude !== null &&
          Math.hypot(
            (candidate.longitude - location.longitude) * 64_000,
            (candidate.latitude - location.latitude) * 111_000,
          ) <= 300;
        return similarName || nearby;
      })
      .map((candidate) => ({
        kind: "place" as const,
        id: candidate.id,
        name: candidate.name,
        distance_m:
          location && candidate.longitude !== null && candidate.latitude !== null
            ? Math.round(
                Math.hypot(
                  (candidate.longitude - location.longitude) * 64_000,
                  (candidate.latitude - location.latitude) * 111_000,
                ),
              )
            : null,
        href: candidate.href,
      })),
  ];
  async function save(formElement: HTMLFormElement, submitNow: boolean) {
    const form = new FormData(formElement);
    const proposed_fields = Object.fromEntries(
      ["name", "category", "editorial_summary", "official_address", "operating_status"]
        .map((field) => [field, String(form.get(field) ?? "").trim()] as const)
        .filter(([, value]) => value.length > 0),
    ) as ProposalFields;
    const evidence = String(form.get("evidence") ?? "")
      .split("\n")
      .map((url) => url.trim())
      .filter(Boolean);
    const payload = {
      id: editing?.id,
      expected_revision: editing?.revision ?? 0,
      submission_type: type as "new_place" | "place_correction",
      target_place_id: place?.id ?? null,
      proposed_fields,
      longitude: location?.longitude ?? null,
      latitude: location?.latitude ?? null,
      evidence,
      reason: String(form.get("reason") ?? "").trim(),
      base_updated_at: place?.updated_at ?? editing?.base_updated_at ?? null,
      submit: submitNow,
    };
    await submit({ command: "submission_save", payload }, JSON.stringify(payload));
  }
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>
          {place ? "Suggested correction" : "Suggested place"}
        </p>
        <h1>{place ? `Improve ${place.name}` : "Suggest a Vilnius place"}</h1>
        <p>
          Provide evidence for a reviewer. This does not publish or alter canonical content.
        </p>
      </header>
      {place ? (
        <section className={styles.section} aria-labelledby="current-record-title">
          <h2 id="current-record-title">Current editorial record</h2>
          <dl>
            <div>
              <dt>Name</dt>
              <dd>{place.name}</dd>
            </div>
            <div>
              <dt>Category</dt>
              <dd>{place.category}</dd>
            </div>
            <div>
              <dt>Address</dt>
              <dd>{place.official_address}</dd>
            </div>
            <div>
              <dt>Description</dt>
              <dd>{place.editorial_summary}</dd>
            </div>
          </dl>
          <p>Leave a proposed field blank when it does not need changing.</p>
        </section>
      ) : null}
      {visibleDuplicates.length ? (
        <aside className={styles.warning}>
          <strong>Possible duplicate{visibleDuplicates.length === 1 ? "" : "s"}</strong>
          <ul>
            {visibleDuplicates.map((hint) => (
              <li key={`${hint.kind}-${hint.id}`}>
                <Link href={hint.href}>{hint.name}</Link>
                {hint.distance_m !== null ? ` · ${Math.round(hint.distance_m)} m away` : ""}
              </li>
            ))}
          </ul>
        </aside>
      ) : null}
      <form
        ref={formRef}
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          void save(event.currentTarget, true);
        }}
      >
        <label>
          Name
          <input
            name="name"
            defaultValue={editing?.proposed_fields.name ?? ""}
            placeholder={place ? `Current: ${place.name}` : undefined}
            onChange={(event) => setProposalName(event.target.value)}
            required={!place}
            maxLength={120}
          />
        </label>
        <label>
          Category
          <select
            name="category"
            defaultValue={editing?.proposed_fields.category ?? ""}
            required={!place}
          >
            <option value="">No change / choose a category</option>
            {COMMUNITY_CATEGORIES.map((category) => (
              <option value={category} key={category}>
                {category}
              </option>
            ))}
          </select>
        </label>
        <label>
          Address or location note
          <input
            name="official_address"
            defaultValue={editing?.proposed_fields.official_address ?? ""}
            placeholder={place ? `Current: ${place.official_address}` : undefined}
            required={!place}
            maxLength={200}
          />
        </label>
        <label>
          Factual description
          <textarea
            name="editorial_summary"
            defaultValue={editing?.proposed_fields.editorial_summary ?? ""}
            placeholder={place ? `Current: ${place.editorial_summary}` : undefined}
            required={!place}
            maxLength={600}
          />
        </label>
        {place ? (
          <label>
            Operating information
            <select
              name="operating_status"
              defaultValue={editing?.proposed_fields.operating_status ?? ""}
            >
              <option value="">No change</option>
              <option value="active">Active</option>
              <option value="temporarily_closed">Temporarily closed</option>
              <option value="permanently_closed">Permanently closed</option>
            </select>
          </label>
        ) : null}
        <LocationPicker value={location} onChange={setLocation} optional={Boolean(place)} />
        <label>
          Why should a reviewer consider this?
          <textarea
            name="reason"
            defaultValue={editing?.reason ?? ""}
            required
            maxLength={1000}
          />
        </label>
        <label>
          Evidence URLs, one per line
          <textarea
            name="evidence"
            defaultValue={editing?.evidence.join("\n") ?? ""}
            required
            maxLength={1502}
          />
        </label>
        <div className={styles.formActions}>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (formRef.current) void save(formRef.current, false);
            }}
          >
            Save draft
          </button>
          <button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Submit for review"}
          </button>
        </div>
        <ActionStatus result={result} />
      </form>
    </main>
  );
}

export function ReviewForm({
  place,
  existing,
}: {
  place: CanonicalCommunityPlace;
  existing?: CommunityItem;
}) {
  const review = existing?.kind === "review" ? existing : null;
  const [traits, setTraits] = useState<ReviewTraits>(review?.traits ?? {});
  const { pending, result, submit } = useCommunityMutation();
  function withdraw() {
    if (!review) return;
    const payload = { id: review.id, expected_revision: review.revision };
    void submit({ command: "review_withdraw", payload }, JSON.stringify(payload));
  }
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const overall_value = Number(form.get("overall_value")) as 0 | 0.5 | 1;
    const payload = {
      place_id: place.id,
      expected_revision: review?.revision ?? 0,
      overall_value,
      body: String(form.get("body") ?? "").trim(),
      visit_context: String(form.get("visit_context") ?? "").trim(),
      visited_on: String(form.get("visited_on") ?? "")
        ? `${String(form.get("visited_on"))}-01`
        : null,
      traits,
    };
    await submit({ command: "review_save", payload }, JSON.stringify(payload));
  }
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Community review</p>
        <h1>Share an experience of {place.name}</h1>
        <p>Your experience is community evidence, not an editorial rating.</p>
      </header>
      <form className={styles.form} onSubmit={(event) => void onSubmit(event)}>
        <fieldset>
          <legend>How did this place land for you?</legend>
          {[
            [0, "Not for me"],
            [0.5, "Mixed"],
            [1, "Worth the visit"],
          ].map(([value, label]) => (
            <label key={String(value)}>
              <input
                type="radio"
                name="overall_value"
                value={value}
                defaultChecked={review ? review.assessment === label : value === 1}
              />
              {label}
            </label>
          ))}
        </fieldset>
        <label>
          What did you notice? <span>(optional)</span>
          <textarea name="body" defaultValue={review?.body ?? ""} maxLength={2000} />
        </label>
        <label>
          Visit context{" "}
          <input
            name="visit_context"
            defaultValue={review?.visit_context ?? ""}
            maxLength={180}
          />
        </label>
        <label>
          Month visited{" "}
          <input
            type="month"
            name="visited_on"
            defaultValue={review?.visited_on?.slice(0, 7) ?? ""}
          />
        </label>
        <fieldset>
          <legend>
            Personal observations <span>(optional)</span>
          </legend>
          {["quiet", "atmospheric", "unexpected"].map((key) => (
            <label key={key}>
              {key}
              <select
                value={traits[key as keyof ReviewTraits] ?? 0}
                onChange={(event) =>
                  setTraits((current) => ({
                    ...current,
                    [key]: Number(event.target.value) as -1 | 0 | 1,
                  }))
                }
              >
                <option value={-1}>Less than expected</option>
                <option value={0}>No observation</option>
                <option value={1}>More than expected</option>
              </select>
            </label>
          ))}
        </fieldset>
        <div className={styles.formActions}>
          <button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Submit experience"}
          </button>
          {review && (review.state === "pending" || review.state === "rejected") ? (
            <button type="button" disabled={pending} onClick={withdraw}>
              Withdraw experience
            </button>
          ) : null}
        </div>
        <ActionStatus result={result} />
      </form>
    </main>
  );
}

export function ReportForm({
  kind,
  id,
}: {
  kind: "place" | "review" | "submission";
  id: string;
}) {
  const { pending, result, submit } = useCommunityMutation();
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Private report</p>
        <h1>Report an issue</h1>
        <p>Reports are visible to you and moderators, not the public.</p>
      </header>
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const reason = String(form.get("reason"));
          if (!REPORT_REASONS.includes(reason as (typeof REPORT_REASONS)[number])) return;
          const payload = {
            target_type: kind,
            target_id: id,
            reason: reason as (typeof REPORT_REASONS)[number],
            details: String(form.get("details") ?? ""),
          };
          void submit({ command: "report_create", payload }, JSON.stringify(payload));
        }}
      >
        <label>
          Reason
          <select name="reason">
            {REPORT_REASONS.map((reason) => (
              <option key={reason}>{reason}</option>
            ))}
          </select>
        </label>
        <label>
          Details <span>(optional)</span>
          <textarea name="details" maxLength={2000} />
        </label>
        <button disabled={pending} type="submit">
          {pending ? "Sending…" : "Send private report"}
        </button>
        <ActionStatus result={result} />
      </form>
    </main>
  );
}

export function ProposalView({ submission }: { submission: CommunitySubmission }) {
  const { pending, result, submit } = useCommunityMutation();
  const vote = async (vote_type: "support" | "challenge" | null) => {
    const payload = {
      submission_id: submission.id,
      vote_type,
      expected_revision: submission.revision,
    };
    await submit({ command: "vote", payload }, JSON.stringify(payload));
  };
  function withdraw() {
    const payload = { id: submission.id, expected_revision: submission.revision };
    void submit({ command: "submission_withdraw", payload }, JSON.stringify(payload));
  }
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Community proposal · {submission.state}</p>
        <h1>{submission.proposed_fields.name ?? "Suggested correction"}</h1>
        <p>{submission.reason}</p>
      </header>
      {!submission.is_owner && submission.state === "under_review" ? (
        <section className={styles.section}>
          <h2>Proposed evidence</h2>
          <dl>
            {Object.entries(submission.proposed_fields).map(([field, value]) => (
              <div key={field}>
                <dt>{field.replaceAll("_", " ")}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {submission.evidence.length ? (
            <ul>
              {submission.evidence.map((url) => (
                <li key={url}>
                  <a href={url} target="_blank" rel="noreferrer nofollow">
                    Evidence source ↗
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p>No external evidence link supplied.</p>
          )}
        </section>
      ) : null}
      <section className={styles.section}>
        <h2>Community evidence</h2>
        <p>
          {submission.support_count} support · {submission.challenge_count} challenge. These
          counts do not publish a place.
        </p>
        <div className={styles.inlineActions}>
          <button disabled={pending} onClick={() => void vote("support")}>
            Confirm
          </button>
          <button disabled={pending} onClick={() => void vote("challenge")}>
            Challenge
          </button>
          {submission.my_vote ? (
            <button disabled={pending} onClick={() => void vote(null)}>
              Retract vote
            </button>
          ) : null}
        </div>
        <ActionStatus result={result} />
      </section>
      {submission.is_owner ? (
        <div className={styles.inlineActions}>
          {submission.state === "draft" || submission.state === "needs_changes" ? (
            <Link href={`/contribute/proposals/${submission.id}/edit`}>Edit proposal</Link>
          ) : null}
          {submission.state === "draft" ||
          submission.state === "submitted" ||
          submission.state === "needs_changes" ? (
            <button type="button" disabled={pending} onClick={withdraw}>
              Withdraw proposal
            </button>
          ) : null}
          <Link href="/contribute">Return to your contributions</Link>
        </div>
      ) : null}
    </main>
  );
}

export function ModerationQueueView({ queue }: { queue: ModerationQueue }) {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Internal moderation</p>
        <h1>Evidence queue</h1>
        <p>
          Actions are explicit, auditable, and never publish canonical data automatically.
        </p>
      </header>
      <ul className={styles.itemList}>
        {queue.items.map((item) => (
          <li key={`${item.kind}-${item.id}`}>
            <Link className={styles.item} href={`/moderate/${item.kind}/${item.id}`}>
              <p className={styles.eyebrow}>
                {item.kind} · {item.state}
              </p>
              <h2>{item.title}</h2>
              <p>Revision {item.revision}</p>
            </Link>
          </li>
        ))}
      </ul>
      {!queue.items.length ? (
        <p className={styles.empty}>No items currently require moderation.</p>
      ) : null}
    </main>
  );
}

function ModeratorEvidence({ detail }: { detail: ModerationDetail }) {
  const { item, current_place: currentPlace } = detail;
  if (item.kind === "submission") {
    const current = currentPlace ?? {};
    return (
      <>
        <h2>Proposal and canonical comparison</h2>
        <p>{item.reason}</p>
        <dl className={styles.comparison}>
          {Object.entries(item.proposed_fields).map(([field, value]) => (
            <div key={field}>
              <dt>{field.replaceAll("_", " ")}</dt>
              <dd>
                <span>Current: {String(current[field] ?? "—")}</span>
                <strong>Proposed: {value}</strong>
              </dd>
            </div>
          ))}
          {item.latitude !== null && item.longitude !== null ? (
            <div>
              <dt>Proposed coordinates</dt>
              <dd>
                <strong>
                  {item.latitude.toFixed(5)} N, {item.longitude.toFixed(5)} E
                </strong>
              </dd>
            </div>
          ) : null}
        </dl>
        <p>
          {item.is_stale
            ? "Warning: the canonical base changed after this proposal was created."
            : "The stored canonical base still matches this proposal."}
        </p>
        <h3>Evidence links</h3>
        {item.evidence.length ? (
          <ul>
            {item.evidence.map((url) => (
              <li key={url}>
                <a href={url} target="_blank" rel="noreferrer nofollow">
                  Open submitted evidence ↗
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p>No external evidence was supplied.</p>
        )}
      </>
    );
  }
  if (item.kind === "review") {
    return (
      <>
        <h2>Community review</h2>
        <p>
          <strong>{item.assessment}</strong> · {item.place_name}
        </p>
        {item.body ? <p>{item.body}</p> : <p>No optional review text.</p>}
        <dl className={styles.comparison}>
          <div>
            <dt>Visit context</dt>
            <dd>{item.visit_context ?? "—"}</dd>
          </div>
          <div>
            <dt>Month visited</dt>
            <dd>{item.visited_on?.slice(0, 7) ?? "—"}</dd>
          </div>
        </dl>
      </>
    );
  }
  return (
    <>
      <h2>Private report target</h2>
      <dl className={styles.comparison}>
        <div>
          <dt>Target type</dt>
          <dd>{item.target_type}</dd>
        </div>
        <div>
          <dt>Target ID</dt>
          <dd>{item.target_id}</dd>
        </div>
        <div>
          <dt>Reason</dt>
          <dd>{item.reason}</dd>
        </div>
        <div>
          <dt>Details</dt>
          <dd>{item.details ?? "—"}</dd>
        </div>
      </dl>
      {currentPlace ? (
        <>
          <h3>Resolved target context</h3>
          <pre className={styles.structured}>{JSON.stringify(currentPlace, null, 2)}</pre>
          {item.target_type === "review" || item.target_type === "submission" ? (
            <Link href={`/moderate/${item.target_type}/${item.target_id}`}>
              Inspect the reported workflow item
            </Link>
          ) : null}
        </>
      ) : (
        <p>Target context is unavailable or no longer visible.</p>
      )}
    </>
  );
}

export function ModerationDetailView({ detail }: { detail: ModerationDetail }) {
  const { pending, result, submit } = useCommunityMutation();
  const [note, setNote] = useState("");
  const [authorMessage, setAuthorMessage] = useState("");
  const state = detail.item.state;
  const actions: [string, string][] =
    detail.item.kind === "submission"
      ? state === "submitted"
        ? [["begin_review", "Begin review"]]
        : state === "under_review"
          ? [
              ["needs_changes", "Request changes"],
              ["accept_for_curation", "Accept for curation"],
              ["reject", "Reject"],
            ]
          : []
      : detail.item.kind === "review"
        ? state === "pending"
          ? [
              ["publish", "Publish"],
              ["reject", "Reject"],
            ]
          : state === "published"
            ? [["hide", "Hide"]]
            : state === "hidden"
              ? [["restore", "Restore"]]
              : []
        : state === "open"
          ? [["begin_review", "Begin review"]]
          : state === "under_review"
            ? [
                ["resolve", "Resolve"],
                ["dismiss", "Dismiss"],
              ]
            : [];
  function moderate(action: string) {
    const payload = {
      kind: detail.item.kind,
      id: detail.item.id,
      expected_revision: detail.item.revision,
      action: action as never,
      note,
      ...(action === "needs_changes" ? { author_message: authorMessage } : {}),
    };
    void submit({ command: "moderate", payload }, JSON.stringify(payload));
  }
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Internal moderation · {detail.item.kind}</p>
        <h1>{detail.author_name}</h1>
        <p>Current state: {"state" in detail.item ? detail.item.state : "open"}</p>
      </header>
      <section className={styles.section}>
        <ModeratorEvidence detail={detail} />
      </section>
      <section className={styles.section}>
        <h2>Audit history</h2>
        <ol>
          {detail.history.map((entry) => (
            <li key={entry.id}>
              <strong>{entry.action}</strong> · {entry.previous_state ?? "—"} →{" "}
              {entry.next_state}
              <br />
              <small>
                {entry.actor_name} · revision {entry.revision} · {entry.created_at}
              </small>
              {entry.note ? <p>{entry.note}</p> : null}
              <details>
                <summary>Revision content</summary>
                <pre className={styles.structured}>
                  {JSON.stringify(entry.changed_content, null, 2)}
                </pre>
              </details>
            </li>
          ))}
        </ol>
      </section>
      <section className={`${styles.section} ${styles.form}`}>
        <h2>Explicit action</h2>
        {actions.length ? (
          <>
            <label>
              Private moderator note
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                required
                minLength={10}
                maxLength={1000}
              />
            </label>
            {detail.item.kind === "submission" && detail.item.state === "under_review" ? (
              <label>
                Author message for requested changes
                <textarea
                  value={authorMessage}
                  onChange={(event) => setAuthorMessage(event.target.value)}
                  minLength={10}
                  maxLength={1000}
                />
              </label>
            ) : null}
            <div className={styles.inlineActions}>
              {actions.map(([action, label]) => (
                <button
                  key={action}
                  type="button"
                  disabled={
                    pending ||
                    note.trim().length < 10 ||
                    (action === "needs_changes" && authorMessage.trim().length < 10)
                  }
                  onClick={() => moderate(action)}
                >
                  {label}
                </button>
              ))}
            </div>
          </>
        ) : (
          <p>No transition is available from this state.</p>
        )}
        <ActionStatus result={result} />
      </section>
    </main>
  );
}

export function CommunityRouteError({ reset }: { reset: () => void }) {
  return (
    <main className={styles.page}>
      <h1>This community page is unavailable</h1>
      <p>Your submitted content has not been changed.</p>
      <button type="button" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
