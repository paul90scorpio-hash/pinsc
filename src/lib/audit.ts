import { promises as fs } from "fs";
import path from "path";
import { neon } from "@neondatabase/serverless";

export type AuditEvent =
  | "legal_accept"
  | "session_ping"
  | "report_create"
  | "help_request";

export type AuditEntry = {
  id: string;
  event: AuditEvent;
  ip: string;
  userAgent?: string;
  path?: string;
  detail?: string;
  createdAt: string;
};

const ON_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = ON_VERCEL
  ? path.join("/tmp", "pinsc-data")
  : path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "audit.json");
/** Keep abuse logs small on free-tier /tmp. */
const MAX_FILE_ENTRIES = 800;

const EVENTS = new Set<AuditEvent>([
  "legal_accept",
  "session_ping",
  "report_create",
  "help_request",
]);

export function isAuditEvent(value: unknown): value is AuditEvent {
  return typeof value === "string" && EVENTS.has(value as AuditEvent);
}

function useNeon(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

function truncateUa(ua: string | null): string | undefined {
  if (!ua) return undefined;
  return ua.slice(0, 240);
}

async function appendFile(entry: AuditEntry): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  let list: AuditEntry[] = [];
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) list = parsed as AuditEntry[];
  } catch {
    list = [];
  }
  list.unshift(entry);
  if (list.length > MAX_FILE_ENTRIES) list.length = MAX_FILE_ENTRIES;
  await fs.writeFile(DATA_FILE, JSON.stringify(list, null, 2), "utf8");
}

async function appendNeon(entry: AuditEntry): Promise<void> {
  const sql = neon(process.env.DATABASE_URL!);
  await sql`
    INSERT INTO audit_log (id, event, ip, user_agent, path, detail, created_at)
    VALUES (
      ${entry.id},
      ${entry.event},
      ${entry.ip},
      ${entry.userAgent ?? null},
      ${entry.path ?? null},
      ${entry.detail ?? null},
      ${entry.createdAt}::timestamptz
    )
  `;
}

/** Best-effort abuse log — never throw into the user flow. */
export async function recordAudit(input: {
  event: AuditEvent;
  ip: string;
  userAgent?: string | null;
  path?: string;
  detail?: string;
}): Promise<void> {
  const entry: AuditEntry = {
    id: crypto.randomUUID(),
    event: input.event,
    ip: input.ip.slice(0, 64) || "unknown",
    userAgent: truncateUa(input.userAgent ?? null),
    path: input.path?.slice(0, 120),
    detail: input.detail?.slice(0, 200),
    createdAt: new Date().toISOString(),
  };

  try {
    if (useNeon()) await appendNeon(entry);
    else await appendFile(entry);
  } catch {
    /* keep product usable if audit storage fails */
  }
}
