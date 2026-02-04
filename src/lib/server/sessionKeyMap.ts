import fs from "node:fs/promises";

export const DEFAULT_SESSIONS_STORE_PATH = "/home/daiki/.openclaw/agents/main/sessions/sessions.json";

type SessionStoreEntry = {
  sessionId: string;
};

type SessionStore = Record<string, SessionStoreEntry>;

export async function resolveSessionKeyBySessionId(
  sessionId: string,
  storePath: string = DEFAULT_SESSIONS_STORE_PATH
): Promise<string | null> {
  const raw = await fs.readFile(storePath, "utf-8");
  const store = JSON.parse(raw) as SessionStore;

  for (const [sessionKey, entry] of Object.entries(store)) {
    if (entry?.sessionId === sessionId) return sessionKey;
  }
  return null;
}
