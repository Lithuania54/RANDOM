import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const jwtPattern = /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g;
const valuePatterns = [
  new RegExp(`${["sb", "secret"].join("_")}_[A-Za-z0-9_-]{16,}`, "g"),
  /sk\.[A-Za-z0-9_-]{20,}/g,
  /postgres(?:ql)?:\/\/[^\s:]+:[^\s@]+@/g,
];

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(absolute) : [absolute];
  });
}

function decodeJwtRole(token) {
  try {
    const payload = token.split(".")[1].replaceAll("-", "+").replaceAll("_", "/");
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")).role;
  } catch {
    return null;
  }
}

function scan(files, scope) {
  const findings = [];
  for (const file of files) {
    const content = readFileSync(file, "utf8");
    if (valuePatterns.some((pattern) => [...content.matchAll(pattern)].length > 0))
      findings.push({ file, scope, kind: "privileged credential shape" });
    if (
      [...(content.match(jwtPattern) ?? [])].some(
        (token) => decodeJwtRole(token) === "service_role",
      )
    )
      findings.push({ file, scope, kind: "service-role JWT" });
  }
  return findings;
}

const tracked = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter(Boolean)
  .map((file) => path.join(root, file));
const staticRoot = path.join(root, ".next", "static");
const builtClient = walk(staticRoot);
const findings = [...scan(tracked, "tracked"), ...scan(builtClient, "built-client")];

if (findings.length) {
  for (const finding of findings)
    console.error(
      `${finding.scope}: ${finding.kind} in ${path.relative(root, finding.file)}`,
    );
  process.exit(1);
}

console.log(
  `Secret scan passed: ${tracked.length} tracked files and ${builtClient.length} built-client files; 0 privileged credentials.`,
);
