#!/usr/bin/env node
/**
 * Кроссплатформенная упаковка проекта ЗооКрым в ZIP-архив
 * с именем zoocrim_v_<N>.zip и автоинкрементом версии.
 *
 * Использование:
 *   node scripts/pack.mjs                 # сохранит в ./archives/zoocrim_v_<N>.zip
 *   node scripts/pack.mjs ./my-folder     # сохранит в указанную папку
 *
 * Исключает .env, .env.*, node_modules, .next, .git, backups, archives, *.log.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

let JSZip;
try {
  ({ default: JSZip } = await import("jszip"));
} catch {
  console.error(
    "Пакет jszip не найден. Сначала выполните `npm install` или используйте scripts/pack.ps1 (Windows) / scripts/pack.sh (Linux/macOS)."
  );
  process.exit(1);
}

const ARCHIVE_PREFIX = "zoocrim_v_";
const VERSION_FILE = ".archive-version";
const ARCHIVE_RE = /^zoocrim_v_(\d+)\.(zip|tar\.gz)$/i;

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

const EXCLUDED_FILES = new Set([".env", ".DS_Store", "Thumbs.db"]);

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(scriptDir, "..");
const outDir = path.resolve(process.cwd(), process.argv[2] || path.join(rootDir, "archives"));

function shouldExclude(name, isDir) {
  if (isDir) return EXCLUDED_DIRS.has(name);
  if (EXCLUDED_FILES.has(name)) return true;
  if (name.startsWith(".env.")) return true;
  if (name.endsWith(".log") || name.endsWith(".tsbuildinfo")) return true;
  if (ARCHIVE_RE.test(name)) return true;
  return false;
}

async function readSavedVersion() {
  try {
    const raw = await fs.readFile(path.join(rootDir, VERSION_FILE), "utf8");
    const n = Number.parseInt(raw.trim(), 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  } catch {
    return 0;
  }
}

async function maxVersionInDir(dir) {
  try {
    const names = await fs.readdir(dir);
    let max = 0;
    for (const name of names) {
      const m = ARCHIVE_RE.exec(name);
      if (m) {
        const n = Number.parseInt(m[1], 10);
        if (Number.isFinite(n) && n > max) max = n;
      }
    }
    return max;
  } catch {
    return 0;
  }
}

async function addDirToZip(currentDir, zip, counter) {
  const entries = await fs.readdir(currentDir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));

  for (const entry of entries) {
    if (shouldExclude(entry.name, entry.isDirectory())) continue;
    if (entry.isSymbolicLink()) continue;

    const fullPath = path.join(currentDir, entry.name);
    const rel = path.relative(rootDir, fullPath).split(path.sep).join("/");

    if (entry.isDirectory()) {
      await addDirToZip(fullPath, zip, counter);
      continue;
    }
    if (!entry.isFile() || rel === VERSION_FILE) continue;

    const data = await fs.readFile(fullPath);
    zip.file(rel, data, {
      unixPermissions: entry.name.endsWith(".sh") ? "755" : "644",
    });
    counter.count += 1;
  }
}

const currentMax = Math.max(
  await readSavedVersion(),
  await maxVersionInDir(rootDir),
  await maxVersionInDir(outDir)
);
const nextVersion = currentMax + 1;
const filename = `${ARCHIVE_PREFIX}${nextVersion}.zip`;
const outPath = path.join(outDir, filename);

await fs.mkdir(outDir, { recursive: true });

const zip = new JSZip();
const counter = { count: 0 };
await addDirToZip(rootDir, zip, counter);
zip.file(VERSION_FILE, `${nextVersion}\n`, { unixPermissions: "644" });
counter.count += 1;

const buffer = await zip.generateAsync({
  type: "nodebuffer",
  compression: "DEFLATE",
  compressionOptions: { level: 6 },
  platform: "UNIX",
});

await fs.writeFile(outPath, buffer);
await fs.writeFile(path.join(rootDir, VERSION_FILE), `${nextVersion}\n`, "utf8");

const sizeMb = (buffer.byteLength / (1024 * 1024)).toFixed(2);
console.log(`Готово: ${outPath}`);
console.log(`Версия: v${nextVersion} | Файлов: ${counter.count} | Размер: ${sizeMb} МБ`);
