import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const docker = process.platform === "win32" ? "docker.exe" : "docker";
const containerLookup = spawnSync(
  docker,
  ["ps", "--filter", "name=supabase_db_vilnius-discovery", "--format", "{{.ID}}"],
  { encoding: "utf8" },
);

if (containerLookup.status !== 0 || !containerLookup.stdout.trim()) {
  process.stderr.write(
    "The local Supabase database container is not running. Run `pnpm db:start` first.\n",
  );
  process.exit(1);
}

const sql = String.raw`
select version();
select postgis_full_version();
analyze public.places;

\echo 'NEARBY NATURAL PLAN'
explain (analyze, buffers, verbose)
select id
from public.discoveries_near(25.2866, 54.6872, 15000, 15);

\echo 'VIEWPORT NATURAL PLAN'
explain (analyze, buffers, verbose)
select id
from public.discoveries_in_view(25.20, 54.64, 25.41, 54.76, 100);

\echo 'NEARBY INDEX PATH'
set enable_seqscan = off;
explain (analyze, buffers, verbose)
select stable_key
from public.places
where publication_state = 'published'
  and moderation_state = 'approved'
  and verification_status = 'verified'
  and operating_status <> 'permanently_closed'
  and extensions.st_dwithin(
    location,
    extensions.st_setsrid(extensions.st_makepoint(25.2866, 54.6872), 4326)::extensions.geography,
    15000
  )
order by location operator(extensions.<->)
  extensions.st_setsrid(extensions.st_makepoint(25.2866, 54.6872), 4326)::extensions.geography
limit 15;

\echo 'VIEWPORT INDEX PATH'
explain (analyze, buffers, verbose)
select stable_key
from public.places
where publication_state = 'published'
  and moderation_state = 'approved'
  and verification_status = 'verified'
  and operating_status <> 'permanently_closed'
  and location operator(extensions.&&)
    extensions.st_makeenvelope(25.20, 54.64, 25.41, 54.76, 4326)::extensions.geography
  and extensions.st_covers(
    extensions.st_makeenvelope(25.20, 54.64, 25.41, 54.76, 4326),
    location::extensions.geometry
  )
order by location operator(extensions.<->)
  extensions.st_setsrid(extensions.st_makepoint(25.305, 54.70), 4326)::extensions.geography
limit 100;
reset enable_seqscan;
`;

const result = spawnSync(
  docker,
  [
    "exec",
    "-i",
    containerLookup.stdout.trim(),
    "psql",
    "-U",
    "postgres",
    "-d",
    "postgres",
    "-v",
    "ON_ERROR_STOP=1",
  ],
  { input: sql, encoding: "utf8" },
);

if (result.status !== 0) {
  process.stderr.write(result.stderr);
  process.exit(result.status ?? 1);
}

const outputDirectory = resolve("artifacts/stage-5");
mkdirSync(outputDirectory, { recursive: true });
const outputPath = resolve(outputDirectory, "spatial-explain.txt");
writeFileSync(outputPath, result.stdout);
console.log(`Captured spatial evidence at ${outputPath}.`);
