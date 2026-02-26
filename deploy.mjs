#!/usr/bin/env node
/**
 * deploy.mjs — Deploy Obsidian Clone to Arweave + spawn AO vault process
 *
 * Usage:
 *   node deploy.mjs --wallet ./wallet.json
 *
 * Prerequisites:
 *   1. Run `npm run build` first
 *   2. Export your ArConnect wallet as a JWK JSON file
 *      (ArConnect → Settings → Export Wallet → Save as wallet.json)
 *   3. Ensure the wallet has AR tokens for upload fees
 *
 * What this does:
 *   1. Uploads the entire `dist/` folder to Arweave as a manifest
 *   2. Spawns an AO vault process with the note-vault.lua source
 *   3. Prints the Arweave URL and process ID to use in the app
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Arweave from 'arweave';
import {
  createDataItemSigner,
  spawn,
  message,
  result,
} from '@permaweb/aoconnect';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ── Parse args ───────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const walletFlagIdx = args.indexOf('--wallet');
const walletPath = walletFlagIdx !== -1 ? args[walletFlagIdx + 1] : './wallet.json';

if (!fs.existsSync(walletPath)) {
  console.error(`\n❌  Wallet file not found: ${walletPath}`);
  console.error('   Export your wallet from ArConnect: Settings → Export Wallet');
  console.error('   Then run: node deploy.mjs --wallet ./wallet.json\n');
  process.exit(1);
}

const distDir = path.join(__dirname, 'dist');
if (!fs.existsSync(distDir)) {
  console.error('\n❌  dist/ not found. Run `npm run build` first.\n');
  process.exit(1);
}

// ── Load wallet ───────────────────────────────────────────────────────────────
const wallet = JSON.parse(fs.readFileSync(walletPath, 'utf-8'));

const arweave = Arweave.init({
  host: 'arweave.net',
  port: 443,
  protocol: 'https',
});

// ── Upload dist/ as an Arweave Path Manifest ─────────────────────────────────
async function uploadFile(filePath, contentType) {
  const data = fs.readFileSync(filePath);
  const tx = await arweave.createTransaction({ data }, wallet);
  tx.addTag('Content-Type', contentType);
  tx.addTag('App-Name', 'obsidian-clone');
  await arweave.transactions.sign(tx, wallet);
  const resp = await arweave.transactions.post(tx);
  if (resp.status !== 200 && resp.status !== 202) {
    throw new Error(`Upload failed for ${filePath}: HTTP ${resp.status}`);
  }
  return tx.id;
}

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const map = {
    '.html': 'text/html',
    '.js':   'application/javascript',
    '.css':  'text/css',
    '.svg':  'image/svg+xml',
    '.png':  'image/png',
    '.jpg':  'image/jpeg',
    '.ico':  'image/x-icon',
    '.json': 'application/json',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.lua':  'text/plain',
    '.txt':  'text/plain',
  };
  return map[ext] || 'application/octet-stream';
}

function walkDir(dir, base = '') {
  const entries = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${entry.name}` : entry.name;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      entries.push(...walkDir(full, rel));
    } else {
      entries.push({ rel, full, mime: getMimeType(full) });
    }
  }
  return entries;
}

async function deployToArweave() {
  console.log('\n🚀  Deploying Obsidian Clone to Arweave...\n');

  const address = await arweave.wallets.jwkToAddress(wallet);
  const balance = arweave.ar.winstonToAr(await arweave.wallets.getBalance(address));
  console.log(`   Wallet: ${address}`);
  console.log(`   Balance: ${balance} AR\n`);

  const files = walkDir(distDir);
  console.log(`   Found ${files.length} files to upload`);

  // Upload each file and collect txIds
  const manifest = { manifest: 'arweave/paths', version: '0.1.0', paths: {} };
  let uploaded = 0;

  for (const file of files) {
    process.stdout.write(`   Uploading ${file.rel}...`);
    const txId = await uploadFile(file.full, file.mime);
    manifest.paths[file.rel] = { id: txId };
    if (file.rel === 'index.html') {
      manifest.index = { path: 'index.html' };
    }
    uploaded++;
    console.log(` ✓ (${txId.slice(0, 8)}…)`);
  }

  // Upload the manifest
  console.log('\n   Uploading path manifest...');
  const manifestData = JSON.stringify(manifest);
  const manifestTx = await arweave.createTransaction({ data: manifestData }, wallet);
  manifestTx.addTag('Content-Type', 'application/x.arweave-manifest+json');
  manifestTx.addTag('App-Name', 'obsidian-clone');
  await arweave.transactions.sign(manifestTx, wallet);
  await arweave.transactions.post(manifestTx);

  const appUrl = `https://arweave.net/${manifestTx.id}`;
  console.log(`\n✅  App deployed!`);
  console.log(`   URL: ${appUrl}`);
  console.log(`   Manifest TX: ${manifestTx.id}\n`);
  return manifestTx.id;
}

// ── Spawn AO vault process ────────────────────────────────────────────────────
const AO_MODULE    = 'Do_Uc2Sju_ffp6Ev0AnLVdPtot15rvMjP-a9VVaA5fM';
const AO_SCHEDULER = '_GQ33BkPtZrqxA84vM8Zk-N2aO3toRoTagSnsDd0QbQ';

async function waitForAOResult(processId, msgId) {
  for (let i = 0; i < 30; i++) {
    try {
      const res = await result({ process: processId, message: msgId });
      if (res?.Messages?.[0]?.Data) return JSON.parse(res.Messages[0].Data);
    } catch { /* not ready */ }
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error('Timed out waiting for AO result');
}

async function spawnVault() {
  console.log('⚙️   Spawning AO vault process...');
  const signer = createDataItemSigner(wallet);

  const processId = await spawn({
    module: AO_MODULE,
    scheduler: AO_SCHEDULER,
    signer,
    tags: [
      { name: 'Name', value: 'ObsidianVault' },
      { name: 'App-Name', value: 'obsidian-clone' },
      { name: 'Version', value: '1.0.0' },
    ],
    data: '',
  });

  console.log(`   Process spawned: ${processId}`);
  console.log('   Loading vault Lua source...');

  // Give the process a moment to initialize
  await new Promise((r) => setTimeout(r, 3000));

  const luaSource = fs.readFileSync(
    path.join(__dirname, 'process', 'note-vault.lua'),
    'utf-8'
  );

  const msgId = await message({
    process: processId,
    signer,
    tags: [{ name: 'Action', value: 'Eval' }],
    data: luaSource,
  });

  await waitForAOResult(processId, msgId);
  console.log(`✅  Vault process ready: ${processId}`);
  return processId;
}

// ── Main ──────────────────────────────────────────────────────────────────────
(async () => {
  try {
    const [appTxId, processId] = await Promise.all([
      deployToArweave(),
      spawnVault(),
    ]);

    const appUrl = `https://arweave.net/${appTxId}`;

    console.log('\n─────────────────────────────────────────────');
    console.log('🎉  Deployment complete!\n');
    console.log(`   App URL:       ${appUrl}`);
    console.log(`   AO Process ID: ${processId}`);
    console.log(`   AO Explorer:   https://www.ao.link/#/process/${processId}`);
    console.log('\n   Open the app URL, click "Connect ArConnect",');
    console.log('   and enter your AO Process ID if not auto-detected.');
    console.log('─────────────────────────────────────────────\n');

    // Save IDs to a local file for reference
    fs.writeFileSync(
      path.join(__dirname, 'deployment.json'),
      JSON.stringify({ appUrl, appTxId, processId, deployedAt: new Date().toISOString() }, null, 2)
    );
    console.log('   Saved to deployment.json\n');
  } catch (err) {
    console.error('\n❌  Deployment failed:', err.message);
    process.exit(1);
  }
})();
