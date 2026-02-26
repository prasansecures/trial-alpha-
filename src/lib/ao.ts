// AO process integration — all note computation runs on AO
// Using @permaweb/aoconnect for message passing and dryrun queries

import { createDataItemSigner, message, dryrun, spawn, result } from '@permaweb/aoconnect';
import type { Note, Folder } from '../types';

// ── Process ID ─────────────────────────────────────────────────────────────
// Set after spawning the process for the first time.
// Stored in localStorage so the app remembers which process to use.
const PROCESS_ID_KEY = 'obsidian-clone-ao-process-id';

export function getStoredProcessId(): string | null {
  return localStorage.getItem(PROCESS_ID_KEY);
}

export function setStoredProcessId(id: string): void {
  localStorage.setItem(PROCESS_ID_KEY, id);
}

// AO module + scheduler for spawning processes
const AO_MODULE  = 'Do_Uc2Sju_ffp6Ev0AnLVdPtot15rvMjP-a9VVaA5fM'; // AOS module
const AO_SCHEDULER = '_GQ33BkPtZrqxA84vM8Zk-N2aO3toRoTagSnsDd0QbQ';

// ── Signer ──────────────────────────────────────────────────────────────────
function getSigner() {
  if (!window.arweaveWallet) {
    throw new Error('ArConnect not found. Please connect your wallet first.');
  }
  return createDataItemSigner(window.arweaveWallet);
}

// ── Spawn new vault process ─────────────────────────────────────────────────
export async function spawnVaultProcess(): Promise<string> {
  const processId = await spawn({
    module: AO_MODULE,
    scheduler: AO_SCHEDULER,
    signer: getSigner(),
    tags: [
      { name: 'Name', value: 'ObsidianVault' },
      { name: 'App-Name', value: 'obsidian-clone' },
      { name: 'Version', value: '1.0.0' },
    ],
    data: '',
  });
  setStoredProcessId(processId);
  return processId;
}

// ── Wait for a result ───────────────────────────────────────────────────────
async function waitForResult(processId: string, msgId: string): Promise<unknown> {
  const MAX_RETRIES = 30;
  for (let i = 0; i < MAX_RETRIES; i++) {
    try {
      const res = await result({ process: processId, message: msgId });
      if (res?.Messages?.[0]?.Data) {
        return JSON.parse(res.Messages[0].Data);
      }
    } catch {
      // Not ready yet
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error('Timed out waiting for AO result');
}

// ── Dryrun (read-only, no signature needed) ─────────────────────────────────
async function dryRun(
  processId: string,
  action: string,
  tags: { name: string; value: string }[] = [],
  data = ''
): Promise<unknown> {
  const res = await dryrun({
    process: processId,
    tags: [{ name: 'Action', value: action }, ...tags],
    data,
  });
  const msg = res?.Messages?.[0];
  if (!msg?.Data) throw new Error(`No response from AO for action ${action}`);
  return JSON.parse(msg.Data);
}

// ── Send message (write, requires signature) ────────────────────────────────
async function sendMessage(
  processId: string,
  action: string,
  tags: { name: string; value: string }[] = [],
  data = ''
): Promise<unknown> {
  const msgId = await message({
    process: processId,
    signer: getSigner(),
    tags: [{ name: 'Action', value: action }, ...tags],
    data,
  });
  return waitForResult(processId, msgId);
}

// ── Note CRUD operations ────────────────────────────────────────────────────

export async function aoGetNotes(processId: string): Promise<Note[]> {
  const res = await dryRun(processId, 'GetNotes') as { success: boolean; notes: Note[] };
  if (!res.success) throw new Error('Failed to get notes');
  return res.notes || [];
}

export async function aoCreateNote(processId: string, note: Note): Promise<void> {
  const res = await sendMessage(processId, 'CreateNote', [], JSON.stringify(note)) as { success: boolean; error?: string };
  if (!res.success) throw new Error(res.error || 'Failed to create note');
}

export async function aoUpdateNote(processId: string, update: Partial<Note> & { id: string }): Promise<void> {
  const res = await sendMessage(processId, 'UpdateNote', [], JSON.stringify(update)) as { success: boolean; error?: string };
  if (!res.success) throw new Error(res.error || 'Failed to update note');
}

export async function aoDeleteNote(processId: string, noteId: string): Promise<void> {
  const res = await sendMessage(processId, 'DeleteNote', [{ name: 'NoteId', value: noteId }], noteId) as { success: boolean; error?: string };
  if (!res.success) throw new Error(res.error || 'Failed to delete note');
}

export async function aoSearchNotes(
  processId: string,
  query: string
): Promise<{ noteId: string; title: string; path: string; snippet: string }[]> {
  const res = await dryRun(processId, 'SearchNotes', [{ name: 'Query', value: query }], query) as {
    success: boolean;
    results: { noteId: string; title: string; path: string; snippet: string }[];
  };
  return res.results || [];
}

export async function aoGetFolders(processId: string): Promise<Folder[]> {
  const res = await dryRun(processId, 'GetFolders') as { success: boolean; folders: Folder[] };
  return res.folders || [];
}

export async function aoSaveFolders(processId: string, folders: Record<string, Folder>): Promise<void> {
  await sendMessage(processId, 'SaveFolders', [], JSON.stringify(folders));
}

export async function aoSeedNotes(processId: string, notes: Note[]): Promise<number> {
  const res = await sendMessage(processId, 'SeedNotes', [], JSON.stringify(notes)) as { success: boolean; seeded: number };
  return res.seeded || 0;
}

export async function aoGetInfo(processId: string): Promise<{
  name: string;
  version: string;
  owner: string;
  noteCount: number;
  folderCount: number;
}> {
  const res = await dryRun(processId, 'Info') as { success: boolean } & {
    name: string; version: string; owner: string; noteCount: number; folderCount: number;
  };
  return res;
}

// ── Load the vault Lua source and eval it in the process ───────────────────
export async function loadVaultProcess(processId: string, luaSource: string): Promise<void> {
  const msgId = await message({
    process: processId,
    signer: getSigner(),
    tags: [{ name: 'Action', value: 'Eval' }],
    data: luaSource,
  });
  await waitForResult(processId, msgId);
}
