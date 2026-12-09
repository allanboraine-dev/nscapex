import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { DbeQuestion } from "@/types/database";

export interface OfflineExamPack {
  subject: string;
  downloadedAt: string;
  sizeBytes: number;
  questions: DbeQuestion[];
}

export interface OutboxEvent {
  client_event_id: string;
  type: "arena_match";
  payload: {
    subject: string;
    score: number;
    total_questions: number;
    duration_seconds: number;
  };
  createdAt: string;
}

interface NscApexDb extends DBSchema {
  exam_packs: {
    key: string;
    value: OfflineExamPack;
  };
  outbox: {
    key: string;
    value: OutboxEvent;
  };
}

const DB_NAME = "nsc-apex-offline-v1";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<NscApexDb>> | null = null;

function getDb(): Promise<IDBPDatabase<NscApexDb>> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("IndexedDB is only available in the browser."));
  }
  if (!dbPromise) {
    dbPromise = openDB<NscApexDb>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("exam_packs")) {
          db.createObjectStore("exam_packs", { keyPath: "subject" });
        }
        if (!db.objectStoreNames.contains("outbox")) {
          db.createObjectStore("outbox", { keyPath: "client_event_id" });
        }
      },
    });
  }
  return dbPromise;
}

export async function saveExamPack(
  subject: string,
  questions: DbeQuestion[]
): Promise<OfflineExamPack> {
  const db = await getDb();
  const serialized = JSON.stringify(questions);
  const pack: OfflineExamPack = {
    subject,
    downloadedAt: new Date().toISOString(),
    sizeBytes: new Blob([serialized]).size,
    questions,
  };
  await db.put("exam_packs", pack);
  return pack;
}

export async function listExamPacks(): Promise<OfflineExamPack[]> {
  const db = await getDb();
  return db.getAll("exam_packs");
}

export async function deleteExamPack(subject: string): Promise<void> {
  const db = await getDb();
  await db.delete("exam_packs", subject);
}

export async function enqueueOutboxEvent(event: OutboxEvent): Promise<void> {
  const db = await getDb();
  await db.put("outbox", event);
}

export async function listOutboxEvents(): Promise<OutboxEvent[]> {
  const db = await getDb();
  return db.getAll("outbox");
}

export async function removeOutboxEvent(clientEventId: string): Promise<void> {
  const db = await getDb();
  await db.delete("outbox", clientEventId);
}

export async function syncOutbox(
  submitFn: (event: OutboxEvent) => Promise<{ ok: boolean }>
): Promise<{ synced: number; remaining: number }> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    const pending = await listOutboxEvents();
    return { synced: 0, remaining: pending.length };
  }

  const events = await listOutboxEvents();
  let synced = 0;

  for (const event of events) {
    try {
      const res = await submitFn(event);
      if (res.ok) {
        await removeOutboxEvent(event.client_event_id);
        synced += 1;
      }
    } catch {
      // Leave in outbox for next online retry
    }
  }

  const remaining = (await listOutboxEvents()).length;
  return { synced, remaining };
}
