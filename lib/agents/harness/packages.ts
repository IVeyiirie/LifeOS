import { execFile } from "node:child_process";
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { SKILLS_DIR } from "./paths";

const execFileAsync = promisify(execFile);

export const HARNESS_PACKAGES_MANIFEST = path.join(
  /* turbopackIgnore: true */ process.cwd(),
  "data",
  "harness",
  "packages.json",
);

export type PackageType = "npm" | "git";

export type InstalledPackage = {
  id: string;
  type: PackageType;
  source: string;
  installedAt: string;
  path: string;
  version?: string;
};

type PackagesManifest = {
  packages: InstalledPackage[];
};

const ALLOWED_GIT_HOSTS = [
  "github.com",
  "gitlab.com",
  "bitbucket.org",
  "raw.githubusercontent.com",
];

function safeSkillId(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
}

export function parsePackageSource(raw: string): {
  type: PackageType;
  spec: string;
  skillId?: string;
} {
  const trimmed = raw.trim();
  let skillId: string | undefined;
  let source = trimmed;

  const hashIdx = source.indexOf("#");
  if (hashIdx > 0) {
    skillId = safeSkillId(source.slice(hashIdx + 1));
    source = source.slice(0, hashIdx);
  }

  if (source.startsWith("npm:")) {
    return { type: "npm", spec: source.slice(4).trim(), skillId };
  }

  if (source.startsWith("git:")) {
    return { type: "git", spec: source.slice(4).trim(), skillId };
  }

  if (source.startsWith("github:")) {
    const slug = source.slice(8).trim().replace(/\.git$/, "");
    return {
      type: "git",
      spec: `https://github.com/${slug}.git`,
      skillId: skillId ?? safeSkillId(slug.split("/").pop() ?? "skill"),
    };
  }

  if (/^https?:\/\//.test(source)) {
    const spec = source.endsWith(".git") ? source : `${source}.git`;
    return { type: "git", spec, skillId };
  }

  throw new Error(
    'Invalid source — use npm:package, git:URL, github:owner/repo, or https://...',
  );
}

function assertGitUrlAllowed(url: string): void {
  let host: string;
  try {
    host = new URL(url.replace(/\.git$/, "")).hostname;
  } catch {
    throw new Error("Invalid git URL");
  }
  if (!ALLOWED_GIT_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))) {
    throw new Error(`Git host not allowed: ${host}`);
  }
}

async function run(cmd: string, args: string[], cwd?: string): Promise<string> {
  const { stdout, stderr } = await execFileAsync(cmd, args, {
    cwd: cwd ?? process.cwd(),
    env: process.env,
    maxBuffer: 20 * 1024 * 1024,
    timeout: 120_000,
  });
  return (stdout || stderr).trim();
}

async function loadManifest(): Promise<PackagesManifest> {
  try {
    const raw = await readFile(HARNESS_PACKAGES_MANIFEST, "utf8");
    return JSON.parse(raw) as PackagesManifest;
  } catch {
    return { packages: [] };
  }
}

async function saveManifest(manifest: PackagesManifest): Promise<void> {
  await mkdir(path.dirname(HARNESS_PACKAGES_MANIFEST), { recursive: true });
  await writeFile(
    HARNESS_PACKAGES_MANIFEST,
    JSON.stringify(manifest, null, 2),
    "utf8",
  );
}

async function pathExists(p: string): Promise<boolean> {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

async function findSkillRoots(
  root: string,
  preferredId?: string,
): Promise<{ id: string; dir: string }[]> {
  const found: { id: string; dir: string }[] = [];

  if (preferredId) {
    const candidates = [
      path.join(root, ".agents", "skills", preferredId),
      path.join(root, "skills", preferredId),
      path.join(root, preferredId),
      root,
    ];
    for (const dir of candidates) {
      if (await pathExists(path.join(dir, "SKILL.md"))) {
        return [{ id: preferredId, dir }];
      }
    }
  }

  const agentsSkills = path.join(root, ".agents", "skills");
  if (await pathExists(agentsSkills)) {
    for (const entry of await readdir(agentsSkills)) {
      const dir = path.join(agentsSkills, entry);
      if (await pathExists(path.join(dir, "SKILL.md"))) {
        found.push({ id: entry, dir });
      }
    }
    if (found.length > 0) return found;
  }

  const skillsDir = path.join(root, "skills");
  if (await pathExists(skillsDir)) {
    for (const entry of await readdir(skillsDir)) {
      const dir = path.join(skillsDir, entry);
      if (await pathExists(path.join(dir, "SKILL.md"))) {
        found.push({ id: entry, dir });
      }
    }
    if (found.length > 0) return found;
  }

  if (await pathExists(path.join(root, "SKILL.md"))) {
    const id =
      preferredId ??
      (safeSkillId(path.basename(root.replace(/\.git$/, ""))) || "skill");
    return [{ id, dir: root }];
  }

  return found;
}

async function copySkillToStore(
  id: string,
  sourceDir: string,
): Promise<string> {
  const safeId = safeSkillId(id);
  if (!safeId) throw new Error("Invalid skill id");

  const dest = path.join(SKILLS_DIR, safeId);
  await mkdir(SKILLS_DIR, { recursive: true });
  await rm(dest, { recursive: true, force: true });
  await cp(sourceDir, dest, { recursive: true });
  return `.agents/skills/${safeId}`;
}

async function installFromGit(
  spec: string,
  skillId?: string,
): Promise<InstalledPackage[]> {
  assertGitUrlAllowed(spec);
  const tmpRoot = await mkdtemp(
    path.join(/* turbopackIgnore: true */ process.cwd(), ".tmp-harness-clone-"),
  );

  try {
    await run("git", ["clone", "--depth", "1", spec, tmpRoot]);
    const roots = await findSkillRoots(tmpRoot, skillId);
    if (roots.length === 0) {
      throw new Error("No SKILL.md found in repository");
    }

    const installed: InstalledPackage[] = [];
    const now = new Date().toISOString();

    for (const { id, dir } of roots) {
      const relPath = await copySkillToStore(id, dir);
      installed.push({
        id,
        type: "git",
        source: spec,
        installedAt: now,
        path: relPath,
      });
    }

    return installed;
  } finally {
    await rm(tmpRoot, { recursive: true, force: true });
  }
}

async function installFromNpm(
  spec: string,
  skillId?: string,
): Promise<InstalledPackage[]> {
  if (!/^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*(@[^\s]+)?$/i.test(spec)) {
    throw new Error("Invalid npm package name");
  }

  const tmpRoot = await mkdtemp(
    path.join(/* turbopackIgnore: true */ process.cwd(), ".tmp-harness-npm-"),
  );

  try {
    await run("npm", ["pack", spec, "--pack-destination", tmpRoot]);
    const files = await readdir(tmpRoot);
    const tgz = files.find((f) => f.endsWith(".tgz"));
    if (!tgz) throw new Error("npm pack did not produce a tarball");

    const extractDir = path.join(tmpRoot, "extract");
    await mkdir(extractDir, { recursive: true });
    await run("tar", ["-xzf", path.join(tmpRoot, tgz), "-C", extractDir]);

    const pkgDirs = await readdir(extractDir);
    const packageRoot =
      pkgDirs.length === 1
        ? path.join(extractDir, pkgDirs[0]!)
        : extractDir;

    const roots = await findSkillRoots(
      packageRoot,
      skillId ?? safeSkillId(spec.split("@")[0] ?? "skill"),
    );
    if (roots.length === 0) {
      throw new Error("No SKILL.md found in npm package");
    }

    const installed: InstalledPackage[] = [];
    const now = new Date().toISOString();

    for (const { id, dir } of roots) {
      const relPath = await copySkillToStore(id, dir);
      installed.push({
        id,
        type: "npm",
        source: `npm:${spec}`,
        installedAt: now,
        path: relPath,
      });
    }

    return installed;
  } finally {
    await rm(tmpRoot, { recursive: true, force: true });
  }
}

export async function listInstalledPackages(): Promise<InstalledPackage[]> {
  const manifest = await loadManifest();
  return manifest.packages.sort((a, b) => a.id.localeCompare(b.id));
}

export async function installPackage(
  source: string,
  skillId?: string,
): Promise<{ ok: true; installed: InstalledPackage[] } | { ok: false; error: string }> {
  try {
    const parsed = parsePackageSource(source);
    const id = skillId ?? parsed.skillId;

    const installed =
      parsed.type === "git"
        ? await installFromGit(parsed.spec, id)
        : await installFromNpm(parsed.spec, id);

    const manifest = await loadManifest();
    for (const pkg of installed) {
      manifest.packages = manifest.packages.filter((p) => p.id !== pkg.id);
      manifest.packages.push(pkg);
    }
    await saveManifest(manifest);

    return { ok: true, installed };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Install failed",
    };
  }
}

export async function uninstallPackage(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const safeId = safeSkillId(id);
  if (!safeId) return { ok: false, error: "Invalid package id" };

  const manifest = await loadManifest();
  const entry = manifest.packages.find((p) => p.id === safeId);
  if (!entry) {
    return { ok: false, error: "Package not in harness manifest" };
  }

  const skillPath = path.join(SKILLS_DIR, safeId);
  await rm(skillPath, { recursive: true, force: true });
  manifest.packages = manifest.packages.filter((p) => p.id !== safeId);
  await saveManifest(manifest);

  return { ok: true };
}
