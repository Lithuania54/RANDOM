import { spawnSync } from "node:child_process";

const pnpmCommand = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const status = spawnSync(pnpmCommand, ["exec", "supabase", "status", "-o", "env"], {
  encoding: "utf8",
  shell: process.platform === "win32",
});

if (status.status !== 0) {
  console.error("Local Supabase is unavailable. Run `pnpm db:start` first.");
  process.exit(status.status ?? 1);
}

const localEnvironment = Object.fromEntries(
  status.stdout
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/^export\s+/, ""))
    .filter((line) => /^[A-Z_]+=/.test(line))
    .map((line) => {
      const separator = line.indexOf("=");
      const key = line.slice(0, separator);
      const serializedValue = line.slice(separator + 1);
      let value = serializedValue;
      try {
        value = JSON.parse(serializedValue);
      } catch {
        value = serializedValue.replace(/^['"]|['"]$/g, "");
      }
      return [key, value];
    }),
);

const requiredKeys = ["API_URL", "PUBLISHABLE_KEY", "SECRET_KEY", "MAILPIT_URL"];
for (const key of requiredKeys) {
  if (!localEnvironment[key]) {
    console.error(`Local Supabase did not report ${key}.`);
    process.exit(1);
  }
}

const commandArguments = process.argv.slice(2);
if (commandArguments[0] === "exec") commandArguments.shift();
if (!commandArguments.length) {
  console.error("Provide a pnpm executable and arguments after `exec`.");
  process.exit(1);
}

const child = spawnSync(pnpmCommand, ["exec", ...commandArguments], {
  env: {
    ...process.env,
    DISCOVERY_REPOSITORY: "fixtures",
    NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: localEnvironment.PUBLISHABLE_KEY,
    NEXT_PUBLIC_SUPABASE_URL: localEnvironment.API_URL,
    SUPABASE_PUBLISHABLE_KEY: localEnvironment.PUBLISHABLE_KEY,
    SUPABASE_TEST_ADMIN_KEY: localEnvironment.SECRET_KEY,
    SUPABASE_URL: localEnvironment.API_URL,
    LOCAL_MAILPIT_URL: localEnvironment.MAILPIT_URL,
  },
  shell: process.platform === "win32",
  stdio: "inherit",
});

process.exit(child.status ?? 1);
