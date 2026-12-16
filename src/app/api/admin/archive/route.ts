import { NextResponse } from "next/server";
import path from "node:path";
import { db } from "@/db";
import { archiveExports } from "@/db/schema";
import { desc, sql } from "drizzle-orm";
import { recordAudit, requireAdmin } from "@/lib/auth";
import {
  buildProjectZipBuffer,
  findMaxArchiveVersionInDir,
  formatArchiveFilename,
  readArchiveVersionFile,
  writeArchiveVersionFile,
} from "@/lib/archive";
import { adminJson, NO_STORE_HEADERS } from "@/lib/security";

export const dynamic = "force-dynamic";

const ARCHIVE_LOCK_KEY = 904218; // arbitrary constant for pg_advisory_xact_lock

async function getCurrentMaxVersion(rootDir: string): Promise<number> {
  const [dbRow, fileVer, rootZipVer, archivesZipVer] = await Promise.all([
    db
      .select({
        maxVer: sql<number>`coalesce(max(${archiveExports.version}), 0)::int`,
      })
      .from(archiveExports),
    readArchiveVersionFile(rootDir),
    findMaxArchiveVersionInDir(rootDir),
    findMaxArchiveVersionInDir(path.join(rootDir, "archives")),
  ]);

  return Math.max(dbRow[0]?.maxVer ?? 0, fileVer, rootZipVer, archivesZipVer);
}

export async function GET(req: Request) {
  const auth = await requireAdmin(req, "archive.download");
  if ("error" in auth) return auth.error;

  const rootDir = process.cwd();
  const [currentVersion, history] = await Promise.all([
    getCurrentMaxVersion(rootDir),
    db
      .select()
      .from(archiveExports)
      .orderBy(desc(archiveExports.version))
      .limit(10),
  ]);

  const nextVersion = currentVersion + 1;

  return adminJson({
    currentVersion,
    nextVersion,
    nextFilename: formatArchiveFilename(nextVersion),
    history,
  });
}

export async function POST(req: Request) {
  const auth = await requireAdmin(req, "archive.download");
  if ("error" in auth) return auth.error;

  const rootDir = process.cwd();

  try {
    const result = await db.transaction(async (tx) => {
      // Serialize concurrent archive downloads so version numbers never collide
      await tx.execute(sql`SELECT pg_advisory_xact_lock(${ARCHIVE_LOCK_KEY})`);

      const [dbRow] = await tx
        .select({
          maxVer: sql<number>`coalesce(max(${archiveExports.version}), 0)::int`,
        })
        .from(archiveExports);

      const [fileVer, rootZipVer, archivesZipVer] = await Promise.all([
        readArchiveVersionFile(rootDir),
        findMaxArchiveVersionInDir(rootDir),
        findMaxArchiveVersionInDir(path.join(rootDir, "archives")),
      ]);

      const nextVersion =
        Math.max(dbRow?.maxVer ?? 0, fileVer, rootZipVer, archivesZipVer) + 1;

      const built = await buildProjectZipBuffer(rootDir, nextVersion);

      const [record] = await tx
        .insert(archiveExports)
        .values({
          version: nextVersion,
          filename: built.filename,
          sizeBytes: built.buffer.byteLength,
          fileCount: built.fileCount,
          createdBy: auth.user.username,
        })
        .returning();

      return { ...built, version: nextVersion, record };
    });

    // Best-effort sync of .archive-version on disk for CLI scripts
    await writeArchiveVersionFile(rootDir, result.version).catch(() => null);

    await recordAudit({
      actor: auth.user,
      action: "archive.download",
      targetType: "archive",
      targetId: result.version,
      details: `${result.filename} (${Math.round(result.buffer.byteLength / 1024)} КБ, файлов: ${result.fileCount})`,
    });

    return new NextResponse(new Uint8Array(result.buffer), {
      status: 200,
      headers: {
        ...NO_STORE_HEADERS,
        "Content-Type": "application/zip",
        "Content-Length": String(result.buffer.byteLength),
        "Content-Disposition": `attachment; filename="${result.filename}"`,
        "X-Archive-Version": String(result.version),
        "X-Archive-Filename": result.filename,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("Archive build error:", err);
    return adminJson(
      { error: "Не удалось собрать архив проекта" },
      500
    );
  }
}
