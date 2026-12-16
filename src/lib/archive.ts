import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";

export const ARCHIVE_PREFIX = "zoocrim_v_";
export const ARCHIVE_VERSION_FILE = ".archive-version";

const EXCLUDED_DIRS = new Set([
  "node_modules",
  ".next",
  ".git",
  "out",
  "build",
  "dist",
  "backups",
  "archives",
  ".turbo",
  "coverage",
]);

const EXCLUDED_EXACT_FILES = new Set([
  ".env",
  ".DS_Store",
  "Thumbs.db",
]);

const ARCHIVE_FILENAME_RE = /^zoocrim_v_(\d+)\.(zip|tar\.gz)$/i;

export function formatArchiveFilename(version: number): string {
  const safe = Math.max(1, Math.floor(version));
  return `${ARCHIVE_PREFIX}${safe}.zip`;
}

export function shouldExcludeEntry(name: string, isDirectory: boolean): boolean {
  if (isDirectory) {
    return EXCLUDED_DIRS.has(name);
  }
  if (EXCLUDED_EXACT_FILES.has(name)) return true;
  if (name.startsWith(".env.")) return true;
  if (name.endsWith(".log")) return true;
  if (name.endsWith(".tsbuildinfo")) return true;
  if (ARCHIVE_FILENAME_RE.test(name)) return true;
  return false;
}

export async function readArchiveVersionFile(rootDir: string): Promise<number> {
  try {
    const raw = await fs.readFile(path.join(rootDir, ARCHIVE_VERSION_FILE), "utf8");
    const parsed = Number.parseInt(raw.trim(), 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export async function writeArchiveVersionFile(
  rootDir: string,
  version: number
): Promise<void> {
  const safe = Math.max(0, Math.floor(version));
  await fs.writeFile(
    path.join(rootDir, ARCHIVE_VERSION_FILE),
    `${safe}\n`,
    "utf8"
  );
}

export async function findMaxArchiveVersionInDir(dir: string): Promise<number> {
  try {
    const entries = await fs.readdir(dir);
    let max = 0;
    for (const name of entries) {
      const match = ARCHIVE_FILENAME_RE.exec(name);
      if (match) {
        const num = Number.parseInt(match[1], 10);
        if (Number.isFinite(num) && num > max) max = num;
      }
    }
    return max;
  } catch {
    return 0;
  }
}

async function collectFiles(
  rootDir: string,
  currentDir: string,
  zip: JSZip,
  counter: { count: number }
): Promise<void> {
  const entries = await fs.readdir(currentDir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));

  for (const entry of entries) {
    if (shouldExcludeEntry(entry.name, entry.isDirectory())) continue;
    // Skip symlinks for safety and portability
    if (entry.isSymbolicLink()) continue;

    const fullPath = path.join(currentDir, entry.name);
    const relPosix = path.relative(rootDir, fullPath).split(path.sep).join("/");

    if (entry.isDirectory()) {
      await collectFiles(rootDir, fullPath, zip, counter);
      continue;
    }

    if (!entry.isFile()) continue;
    // .archive-version will be injected with the new version number below
    if (relPosix === ARCHIVE_VERSION_FILE) continue;

    const data = await fs.readFile(fullPath);
    const isShellScript = entry.name.endsWith(".sh");
    zip.file(relPosix, data, {
      unixPermissions: isShellScript ? "755" : "644",
    });
    counter.count += 1;
  }
}

export async function buildProjectZipBuffer(
  rootDir: string,
  version: number
): Promise<{ buffer: Buffer; fileCount: number; filename: string }> {
  const zip = new JSZip();
  const counter = { count: 0 };

  await collectFiles(rootDir, rootDir, zip, counter);

  // Embed the incremented version so future packs after unpacking continue cleanly
  zip.file(ARCHIVE_VERSION_FILE, `${Math.max(1, Math.floor(version))}\n`, {
    unixPermissions: "644",
  });
  counter.count += 1;

  const buffer = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
    platform: "UNIX",
  });

  return {
    buffer,
    fileCount: counter.count,
    filename: formatArchiveFilename(version),
  };
}
