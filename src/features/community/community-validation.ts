import {
  COMMUNITY_CATEGORIES,
  REPORT_REASONS,
  REVIEW_DIMENSIONS,
  VILNIUS_PROPOSAL_BOUNDS,
  type CommunityRequest,
  type ProposalFields,
} from "./community-contract";

export const isCommunityId = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const textWithin = (value: unknown, min: number, max: number): value is string =>
  typeof value === "string" &&
  value.trim().length >= min &&
  value.length <= max &&
  !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value);
const includes = (values: readonly unknown[], value: unknown) => values.includes(value);
const keysWithin = (value: Record<string, unknown>, keys: string[]) =>
  Object.keys(value).every((key) => keys.includes(key));
const revision = (value: unknown) => Number.isSafeInteger(value) && Number(value) >= 0;

export function isSafeEvidenceUrl(value: unknown): value is string {
  if (!textWithin(value, 1, 500) || value !== value.trim() || /[\s\\]/.test(value))
    return false;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/.test(host) &&
      !/(^|\.)(localhost|local|internal|invalid|test)$/.test(host) &&
      !host.endsWith(".localhost") &&
      !host.includes("..")
    );
  } catch {
    return false;
  }
}

export function isProposalPoint(longitude: unknown, latitude: unknown) {
  const b = VILNIUS_PROPOSAL_BOUNDS;
  return (
    typeof longitude === "number" &&
    Number.isFinite(longitude) &&
    longitude >= b.west &&
    longitude <= b.east &&
    typeof latitude === "number" &&
    Number.isFinite(latitude) &&
    latitude >= b.south &&
    latitude <= b.north
  );
}

function validFields(fields: unknown): fields is ProposalFields {
  if (
    !object(fields) ||
    !keysWithin(fields, [
      "name",
      "category",
      "editorial_summary",
      "official_address",
      "operating_status",
    ])
  )
    return false;
  return Object.entries(fields).every(([key, value]) => {
    if (key === "name") return textWithin(value, 2, 120);
    if (key === "category") return includes(COMMUNITY_CATEGORIES, value);
    if (key === "editorial_summary") return textWithin(value, 20, 600);
    if (key === "official_address") return textWithin(value, 3, 200);
    return includes(["active", "temporarily_closed", "permanently_closed"], value);
  });
}

function validPayload(command: unknown, p: Record<string, unknown>) {
  switch (command) {
    case "submission_save": {
      if (
        !keysWithin(p, [
          "id",
          "expected_revision",
          "submission_type",
          "target_place_id",
          "proposed_fields",
          "longitude",
          "latitude",
          "evidence",
          "reason",
          "base_updated_at",
          "submit",
        ]) ||
        (p.id !== undefined && !isCommunityId(p.id)) ||
        !revision(p.expected_revision) ||
        typeof p.submit !== "boolean" ||
        !validFields(p.proposed_fields) ||
        !textWithin(p.reason, 10, 1000) ||
        !Array.isArray(p.evidence) ||
        p.evidence.length < 1 ||
        p.evidence.length > 3 ||
        !p.evidence.every(isSafeEvidenceUrl)
      )
        return false;
      const point = isProposalPoint(p.longitude, p.latitude);
      const fields = p.proposed_fields;
      if (!point && !(p.longitude === null && p.latitude === null)) return false;
      if (p.submission_type === "new_place")
        return (
          p.target_place_id === null &&
          p.base_updated_at === null &&
          point &&
          ["name", "category", "editorial_summary", "official_address"].every(
            (key) => key in fields,
          )
        );
      return (
        p.submission_type === "place_correction" &&
        isCommunityId(p.target_place_id) &&
        textWithin(p.base_updated_at, 10, 40) &&
        Number.isFinite(Date.parse(p.base_updated_at)) &&
        (Object.keys(p.proposed_fields).length > 0 || point)
      );
    }
    case "submission_withdraw":
    case "review_withdraw":
      return (
        keysWithin(p, ["id", "expected_revision"]) &&
        isCommunityId(p.id) &&
        revision(p.expected_revision)
      );
    case "review_save": {
      if (
        !keysWithin(p, [
          "place_id",
          "expected_revision",
          "overall_value",
          "body",
          "visit_context",
          "visited_on",
          "traits",
        ]) ||
        !isCommunityId(p.place_id) ||
        !revision(p.expected_revision) ||
        !includes([0, 0.5, 1], p.overall_value) ||
        !textWithin(p.body, 0, 2000) ||
        !textWithin(p.visit_context, 0, 200) ||
        !object(p.traits) ||
        !keysWithin(p.traits, [...REVIEW_DIMENSIONS]) ||
        !Object.values(p.traits).every((value) => includes([-1, 0, 1], value))
      )
        return false;
      if (p.visited_on === null) return true;
      return (
        typeof p.visited_on === "string" &&
        /^\d{4}-(0[1-9]|1[0-2])-01$/.test(p.visited_on) &&
        p.visited_on >= "1900-01-01" &&
        p.visited_on <= new Date().toISOString().slice(0, 10)
      );
    }
    case "vote":
      return (
        keysWithin(p, ["submission_id", "vote_type", "expected_revision"]) &&
        isCommunityId(p.submission_id) &&
        includes(["support", "challenge", null], p.vote_type) &&
        revision(p.expected_revision)
      );
    case "report_create":
      return (
        keysWithin(p, ["target_type", "target_id", "reason", "details"]) &&
        includes(["place", "review", "submission"], p.target_type) &&
        isCommunityId(p.target_id) &&
        includes(REPORT_REASONS, p.reason) &&
        textWithin(p.details, 0, 2000)
      );
    case "moderate":
      return (
        keysWithin(p, [
          "kind",
          "id",
          "expected_revision",
          "action",
          "note",
          "author_message",
        ]) &&
        includes(["submission", "review", "report"], p.kind) &&
        isCommunityId(p.id) &&
        revision(p.expected_revision) &&
        includes(
          [
            "begin_review",
            "needs_changes",
            "accept_for_curation",
            "reject",
            "publish",
            "hide",
            "restore",
            "resolve",
            "dismiss",
          ],
          p.action,
        ) &&
        textWithin(p.note, 10, 1000) &&
        (p.author_message === undefined || textWithin(p.author_message, 0, 1000)) &&
        (p.action !== "needs_changes" || textWithin(p.author_message, 10, 1000))
      );
    default:
      return false;
  }
}

export function validateCommunityRequest(
  input: unknown,
): { valid: true; value: CommunityRequest } | { valid: false; message: string } {
  const failure = {
    valid: false as const,
    message: "Check the required fields, evidence URLs, location and allowed values.",
  };
  if (
    !object(input) ||
    !keysWithin(input, ["command", "payload", "operationId"]) ||
    !isCommunityId(input.operationId) ||
    !object(input.payload)
  )
    return failure;
  try {
    if (
      JSON.stringify(input).length > 32_000 ||
      !validPayload(input.command, input.payload)
    )
      return failure;
  } catch {
    return failure;
  }
  return { valid: true, value: input as unknown as CommunityRequest };
}

export function assessmentFor(value: number) {
  return value === 0 ? "Not for me" : value === 0.5 ? "Mixed" : "Worth the visit";
}

export function diffProposal(base: Record<string, unknown> | null, fields: ProposalFields) {
  return Object.entries(fields)
    .filter(([field, proposed]) => base?.[field] !== proposed)
    .map(([field, proposed]) => ({
      field,
      previous: base?.[field] ?? null,
      proposed,
    }));
}

export interface DuplicateHint {
  kind: "place" | "submission";
  id: string;
  name: string;
  distance_m: number | null;
  href: string;
}
export interface DuplicateCandidate {
  kind: "place" | "submission";
  id: string;
  name: string;
  longitude: number | null;
  latitude: number | null;
  href: string;
}
export function findDuplicateHints(
  name: string,
  longitude: number | null,
  latitude: number | null,
  candidates: DuplicateCandidate[],
): DuplicateHint[] {
  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const query = normalize(name);
  return candidates
    .flatMap((candidate) => {
      const normalized = normalize(candidate.name);
      const similar =
        query.length >= 3 &&
        normalized.length >= 3 &&
        (normalized.includes(query) || query.includes(normalized));
      const distance =
        longitude !== null &&
        latitude !== null &&
        candidate.longitude !== null &&
        candidate.latitude !== null
          ? Math.round(
              Math.hypot(
                (longitude - candidate.longitude) * Math.cos((latitude * Math.PI) / 180),
                latitude - candidate.latitude,
              ) * 111_195,
            )
          : null;
      return similar || (distance !== null && distance <= 300)
        ? [
            {
              kind: candidate.kind,
              id: candidate.id,
              name: candidate.name,
              distance_m: distance,
              href: candidate.href,
            },
          ]
        : [];
    })
    .sort(
      (a, b) =>
        (a.distance_m ?? Infinity) - (b.distance_m ?? Infinity) || a.id.localeCompare(b.id),
    )
    .slice(0, 5);
}
