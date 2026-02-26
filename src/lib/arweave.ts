// ArConnect wallet integration
// Docs: https://docs.arconnect.io

export type WalletPermission =
  | 'ACCESS_ADDRESS'
  | 'ACCESS_PUBLIC_KEY'
  | 'ACCESS_ALL_ADDRESSES'
  | 'SIGN_TRANSACTION'
  | 'ENCRYPT'
  | 'DECRYPT'
  | 'SIGNATURE'
  | 'ACCESS_ARWEAVE_CONFIG';

declare global {
  interface Window {
    arweaveWallet?: {
      connect: (permissions: WalletPermission[], appInfo?: { name?: string; logo?: string }) => Promise<void>;
      disconnect: () => Promise<void>;
      getActiveAddress: () => Promise<string>;
      getActivePublicKey: () => Promise<string>;
      getPermissions: () => Promise<WalletPermission[]>;
      sign: (transaction: unknown) => Promise<unknown>;
      dispatch: (transaction: unknown) => Promise<{ id: string; type: string }>;
    };
  }
}

export const REQUIRED_PERMISSIONS: WalletPermission[] = [
  'ACCESS_ADDRESS',
  'ACCESS_PUBLIC_KEY',
  'SIGN_TRANSACTION',
];

/** Check if ArConnect is installed */
export function isArConnectInstalled(): boolean {
  return typeof window !== 'undefined' && !!window.arweaveWallet;
}

/** Connect ArConnect and request permissions */
export async function connectWallet(): Promise<string> {
  if (!isArConnectInstalled()) {
    throw new Error(
      'ArConnect not found. Please install it from https://arconnect.io'
    );
  }
  await window.arweaveWallet!.connect(REQUIRED_PERMISSIONS, {
    name: 'Obsidian Clone',
    logo: 'https://arweave.net/9mEv_K9C2WuK4rChJj1vc_MzlJsB2CYe3FbkPhEDd_A',
  });
  const address = await window.arweaveWallet!.getActiveAddress();
  return address;
}

/** Disconnect wallet */
export async function disconnectWallet(): Promise<void> {
  if (!isArConnectInstalled()) return;
  await window.arweaveWallet!.disconnect();
}

/** Get current wallet address (returns null if not connected) */
export async function getWalletAddress(): Promise<string | null> {
  if (!isArConnectInstalled()) return null;
  try {
    const perms = await window.arweaveWallet!.getPermissions();
    if (!perms.includes('ACCESS_ADDRESS')) return null;
    return await window.arweaveWallet!.getActiveAddress();
  } catch {
    return null;
  }
}

/** Shorten an Arweave address for display */
export function shortenAddress(addr: string): string {
  if (!addr) return '';
  return `${addr.slice(0, 5)}…${addr.slice(-4)}`;
}
