import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

import { verifiedVilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import { SupabaseDiscoveryRepository } from "@/features/discoveries/supabase-discovery-repository";
import { createSupabaseDiscoveryRpc } from "@/lib/supabase/discovery-rpc";

const supabaseCli = resolve("node_modules/supabase/dist/supabase.js");
const statusResult = spawnSync(process.execPath, [supabaseCli, "status", "-o", "json"], {
  encoding: "utf8",
});

if (statusResult.status !== 0 || !statusResult.stdout) {
  process.stderr.write(statusResult.stderr ?? "Local Supabase is not running.\n");
  process.exit(statusResult.status ?? 1);
}

const status = JSON.parse(statusResult.stdout) as {
  API_URL: string;
  PUBLISHABLE_KEY?: string;
  ANON_KEY: string;
};
const repository = new SupabaseDiscoveryRepository(
  createSupabaseDiscoveryRpc({
    url: status.API_URL,
    publishableKey: status.PUBLISHABLE_KEY ?? status.ANON_KEY,
  }),
  verifiedVilniusDiscoveries,
);

const databaseDiscoveries = await repository.listVerifiedDiscoveries();
const fixtureById = new Map(
  verifiedVilniusDiscoveries.map((discovery) => [discovery.id, discovery]),
);

if (databaseDiscoveries.length !== 26) {
  throw new Error(
    `Expected 26 database discoveries; received ${databaseDiscoveries.length}.`,
  );
}

for (const databaseDiscovery of databaseDiscoveries) {
  const fixture = fixtureById.get(databaseDiscovery.id);
  if (!fixture)
    throw new Error(`Database returned unknown stable ID ${databaseDiscovery.id}.`);
  if (JSON.stringify(databaseDiscovery) !== JSON.stringify(fixture)) {
    throw new Error(`Fixture/database parity mismatch for ${databaseDiscovery.id}.`);
  }
}

console.log(
  "Supabase/fixture parity passed for 26 verified discoveries, including stable IDs, coordinates, traits, provenance, and media rights metadata.",
);
