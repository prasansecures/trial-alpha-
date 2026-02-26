import { useEffect, useState, useCallback } from 'react';
import { Wallet, LogOut, Loader2, AlertCircle, RefreshCw, CheckCircle2, ExternalLink } from 'lucide-react';
import { useAppStore } from '../../store';
import {
  isArConnectInstalled,
  connectWallet,
  disconnectWallet,
  getWalletAddress,
  shortenAddress,
} from '../../lib/arweave';
import {
  getStoredProcessId,
  setStoredProcessId,
  spawnVaultProcess,
  loadVaultProcess,
  aoGetNotes,
  aoSeedNotes,
  aoGetFolders,
  aoSaveFolders,
} from '../../lib/ao';

type Status =
  | 'idle'
  | 'connecting'
  | 'spawning'
  | 'loading-process'
  | 'seeding'
  | 'syncing'
  | 'ready'
  | 'error';

// Fetch the Lua source from the bundled asset
async function fetchLuaSource(): Promise<string> {
  const res = await fetch('/process/note-vault.lua');
  if (!res.ok) throw new Error('Could not load vault process source');
  return res.text();
}

export function WalletConnect() {
  const theme = useAppStore((s) => s.theme);
  const notes = useAppStore((s) => s.notes);
  const folders = useAppStore((s) => s.folders);
  const setAoProcessId = useAppStore((s) => s.setAoProcessId);
  const setWalletAddress = useAppStore((s) => s.setWalletAddress);
  const aoProcessId = useAppStore((s) => s.aoProcessId);
  const walletAddress = useAppStore((s) => s.walletAddress);
  const loadNotesFromAO = useAppStore((s) => s.loadNotesFromAO);

  const [status, setStatus] = useState<Status>('idle');
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');
  const [processIdInput, setProcessIdInput] = useState('');
  const [showProcessInput, setShowProcessInput] = useState(false);

  // On mount: check if already connected
  useEffect(() => {
    (async () => {
      const addr = await getWalletAddress();
      if (addr) {
        setWalletAddress(addr);
        const pid = getStoredProcessId();
        if (pid) {
          setAoProcessId(pid);
          await syncFromAO(pid);
        }
      }
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const syncFromAO = useCallback(async (pid: string) => {
    setStatus('syncing');
    setStatusMsg('Loading notes from AO…');
    try {
      const [aoNotes, aoFolders] = await Promise.all([aoGetNotes(pid), aoGetFolders(pid)]);
      loadNotesFromAO(aoNotes, aoFolders);
      setStatus('ready');
      setStatusMsg(`${aoNotes.length} notes loaded`);
    } catch (e) {
      setStatus('error');
      setError(`Sync failed: ${(e as Error).message}`);
    }
  }, [loadNotesFromAO]);

  const handleConnect = useCallback(async () => {
    if (!isArConnectInstalled()) {
      window.open('https://arconnect.io', '_blank');
      return;
    }
    setError('');
    try {
      setStatus('connecting');
      setStatusMsg('Connecting ArConnect…');
      const addr = await connectWallet();
      setWalletAddress(addr);

      const existingPid = getStoredProcessId();
      if (existingPid) {
        setAoProcessId(existingPid);
        await syncFromAO(existingPid);
        return;
      }

      // Spawn new AO vault process
      setStatus('spawning');
      setStatusMsg('Spawning AO vault process…');
      const pid = await spawnVaultProcess();
      setAoProcessId(pid);

      // Load the Lua source into the process
      setStatus('loading-process');
      setStatusMsg('Loading vault code…');
      const lua = await fetchLuaSource();
      await loadVaultProcess(pid, lua);

      // Seed existing notes from localStorage into the process
      const noteList = Object.values(notes);
      if (noteList.length > 0) {
        setStatus('seeding');
        setStatusMsg(`Seeding ${noteList.length} notes to AO…`);
        await aoSeedNotes(pid, noteList);
        await aoSaveFolders(pid, folders);
      }

      setStatus('ready');
      setStatusMsg('Vault ready!');
    } catch (e) {
      setStatus('error');
      setError((e as Error).message);
    }
  }, [notes, folders, setAoProcessId, setWalletAddress, syncFromAO]);

  const handleDisconnect = useCallback(async () => {
    await disconnectWallet();
    setWalletAddress(null);
    setStatus('idle');
    setStatusMsg('');
  }, [setWalletAddress]);

  const handleUseExistingProcess = useCallback(async () => {
    const pid = processIdInput.trim();
    if (!pid) return;
    setStoredProcessId(pid);
    setAoProcessId(pid);
    setShowProcessInput(false);
    await syncFromAO(pid);
  }, [processIdInput, setAoProcessId, syncFromAO]);

  const borderClass = theme === 'dark' ? 'border-obsidian-border' : 'border-gray-200';
  const bgClass = theme === 'dark' ? 'bg-obsidian-surface' : 'bg-gray-50';
  const textClass = theme === 'dark' ? 'text-obsidian-text' : 'text-gray-900';
  const mutedClass = theme === 'dark' ? 'text-obsidian-muted' : 'text-gray-500';
  const surface2Class = theme === 'dark' ? 'bg-obsidian-surface2' : 'bg-gray-100';

  if (walletAddress && aoProcessId) {
    // Compact connected indicator
    return (
      <div className={`flex items-center gap-2 px-3 py-2 border-t ${borderClass} flex-shrink-0`}>
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          {status === 'syncing' ? (
            <Loader2 size={12} className="animate-spin text-obsidian-blue flex-shrink-0" />
          ) : (
            <CheckCircle2 size={12} className="text-obsidian-green flex-shrink-0" />
          )}
          <div className="min-w-0">
            <div className={`text-xs font-mono truncate ${textClass}`}>
              {shortenAddress(walletAddress)}
            </div>
            <div className={`text-xs truncate ${mutedClass}`} title={aoProcessId}>
              AO: {aoProcessId.slice(0, 8)}…
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            onClick={() => syncFromAO(aoProcessId)}
            title="Sync from AO"
            className={`p-1 rounded ${mutedClass} hover:text-obsidian-blue`}
          >
            <RefreshCw size={12} />
          </button>
          <a
            href={`https://www.ao.link/#/process/${aoProcessId}`}
            target="_blank"
            rel="noreferrer"
            title="View on ao.link"
            className={`p-1 rounded ${mutedClass} hover:text-obsidian-blue`}
          >
            <ExternalLink size={12} />
          </a>
          <button
            onClick={handleDisconnect}
            title="Disconnect wallet"
            className={`p-1 rounded ${mutedClass} hover:text-obsidian-red`}
          >
            <LogOut size={12} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`px-3 py-3 border-t ${borderClass} ${bgClass} flex-shrink-0`}>
      {error && (
        <div className="flex items-start gap-2 mb-2 text-xs text-obsidian-red">
          <AlertCircle size={12} className="flex-shrink-0 mt-0.5" />
          <span className="break-all">{error}</span>
        </div>
      )}

      {status !== 'idle' && status !== 'error' && (
        <div className={`flex items-center gap-2 mb-2 text-xs ${mutedClass}`}>
          <Loader2 size={12} className="animate-spin flex-shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      <button
        onClick={handleConnect}
        disabled={['connecting', 'spawning', 'loading-process', 'seeding', 'syncing'].includes(status)}
        className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded text-xs font-medium transition-colors ${
          theme === 'dark'
            ? 'bg-obsidian-purple text-white hover:opacity-90 disabled:opacity-50'
            : 'bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-50'
        }`}
      >
        <Wallet size={13} />
        {isArConnectInstalled() ? 'Connect ArConnect' : 'Install ArConnect'}
      </button>

      {/* Option to use an existing process */}
      <div className="mt-2">
        {showProcessInput ? (
          <div className="space-y-1">
            <input
              placeholder="Paste process ID…"
              value={processIdInput}
              onChange={(e) => setProcessIdInput(e.target.value)}
              className={`w-full text-xs border rounded px-2 py-1 ${
                theme === 'dark'
                  ? 'bg-obsidian-surface2 border-obsidian-border text-obsidian-text'
                  : 'bg-white border-gray-300 text-gray-900'
              }`}
            />
            <div className="flex gap-1">
              <button
                onClick={handleUseExistingProcess}
                className={`flex-1 text-xs px-2 py-1 rounded ${surface2Class} ${textClass}`}
              >
                Use this process
              </button>
              <button
                onClick={() => setShowProcessInput(false)}
                className={`text-xs px-2 py-1 rounded ${mutedClass}`}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowProcessInput(true)}
            className={`w-full text-xs ${mutedClass} hover:${textClass} py-1`}
          >
            Already have a vault process?
          </button>
        )}
      </div>
    </div>
  );
}
