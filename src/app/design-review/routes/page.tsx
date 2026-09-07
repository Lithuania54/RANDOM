import Link from "next/link";
import { notFound } from "next/navigation";

import { verifiedVilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import { routeStopWorldId, type AuthoredRoute } from "@/features/routes/route-contract";
import { RouteExperience } from "@/features/routes/route-experience";

const reviewPlaces = verifiedVilniusDiscoveries.slice(0, 2);
const route: AuthoredRoute = {
  id: "83000000-0000-4000-8000-000000000001",
  slug: "route-review-specimen",
  title: "An authored Vilnius thread",
  summary:
    "A controlled route specimen with canonical stops and one geographic story beat.",
  provenance: "editorial",
  curatorLabel: "Vilnius Discovery editorial",
  expectedDurationMinutes: 95,
  expectedDistanceMeters: 3_200,
  estimateNote: "Editorial estimate for this controlled review sequence.",
  geometryLengthMeters: null,
  pathCoordinates: null,
  pathKind: "story-connector",
  stops: [
    ...reviewPlaces.map((place, position) => ({
      id: `84000000-0000-4000-8000-00000000000${position + 1}`,
      position: position + 1,
      place,
      location: place.location,
      label: place.name,
      note: position === 0 ? "A canonical opening stop." : "A canonical closing stop.",
      dwellMinutes: 25,
    })),
    {
      id: "84000000-0000-4000-8000-000000000003",
      position: 3,
      place: null,
      location: { longitude: 25.287, latitude: 54.686 },
      label: "Geographic story beat",
      note: "This point deliberately claims no canonical place.",
      dwellMinutes: 0,
    },
  ],
};

export default async function RouteDesignReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const { state = "connector" } = await searchParams;
  if (state === "empty" || state === "error") {
    return (
      <main
        data-development-review="routes"
        style={{ margin: "0 auto", maxWidth: 760, padding: "3rem 1rem" }}
      >
        <p>Development-only review</p>
        <h1>{state === "empty" ? "Empty route" : "Unavailable route"}</h1>
        <p>
          {state === "empty"
            ? "No authored stops have been supplied for this controlled state."
            : "The route could not be confirmed; no path or navigation claim is shown."}
        </p>
        <Link href="/design-review/routes">Back to route specimen</Link>
      </main>
    );
  }
  const withPath = state === "path";
  const selected = state === "selected" ? routeStopWorldId(route.stops[2]) : undefined;
  const specimen: AuthoredRoute = withPath
    ? {
        ...route,
        pathCoordinates: [
          [25.2668, 54.6917],
          [25.276, 54.686],
          [25.287, 54.686],
        ],
        pathKind: "authored-path",
        geometryLengthMeters: 2_140,
      }
    : route;
  return (
    <div data-development-review="routes">
      <nav
        aria-label="Route specimens"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 16,
          padding: "0.75rem 1rem",
          position: "relative",
          zIndex: 80,
        }}
      >
        <Link href="/design-review/routes">Connector</Link>
        <Link href="/design-review/routes?state=path">Authored path</Link>
        <Link href="/design-review/routes?state=selected">Selected geographic stop</Link>
        <Link href="/design-review/routes?state=empty">Empty</Link>
        <Link href="/design-review/routes?state=error">Error</Link>
      </nav>
      <RouteExperience route={specimen} initialStopId={selected} />
    </div>
  );
}
