import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { buildDossier } from './vendor/makefun-board.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface Protocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: Protocol[];
  watchlist: string[];
}

interface BoardRow {
  slug: string;
  name: string;
  rank: number;
  implied_value_usd: number;
  category: string;
  chains: string[];
  tvl_usd: number;
  change_7d: number;
  farm_steps: string[];
}

const INPUT_PATH = fs.existsSync('/input/snapshot.json') ? '/input/snapshot.json' : (process.env.MAKEFUN_INPUT_DIR ? path.join(process.env.MAKEFUN_INPUT_DIR, 'snapshot.json') : path.join(__dirname, 'snapshot.json'));
const OUTPUT_DIR = fs.existsSync('/output') ? '/output' : (process.env.MAKEFUN_OUTPUT_DIR ? process.env.MAKEFUN_OUTPUT_DIR : path.join(__dirname, 'dist_output'));

const CATEGORY_MULTIPLIERS: Record<string, number> = {
  'Dexes': 2.8,
  'Derivatives': 3.5,
  'Lending': 1.9,
  'Yield': 1.4,
  'Cross Chain': 2.2,
  'Synthetics': 2.6,
  'RWA': 3.2,
  'Services': 1.8,
  'default': 1.5
};

function generateFarmSteps(p: Protocol): string[] {
  const chainName = p.chains && p.chains.length > 0 ? p.chains[0] : 'Ethereum Mainnet';
  const cat = p.category || 'DeFi protocol';

  return [
    `Connect an active Web3 wallet to ${p.name} official deployment on ${chainName} and complete onboarding.`,
    `Deposit eligible liquidity into primary ${p.name} vaults or pools to establish verified on-chain TVL share.`,
    `Execute core ${cat} interactions weekly to build consistent transaction volume and active user tier status.`,
    `Participate in snapshot governance votes and testnet modules to qualify for highest tier retroactive allocations.`
  ];
}

function calculateImpliedValue(p: Protocol): number {
  const mult = CATEGORY_MULTIPLIERS[p.category || 'default'] || CATEGORY_MULTIPLIERS['default'];
  const tvl = Math.max(p.tvl_usd || 0, 100000);
  const momentum = 1 + Math.max(-0.5, Math.min(1.5, (p.change_7d || 0) / 100));
  return Math.max(Math.round(tvl * mult * momentum), 250000);
}

function run() {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const rawData = fs.readFileSync(INPUT_PATH, 'utf-8');
  const snapshot: Snapshot = JSON.parse(rawData);

  const watchlistSet = new Set(snapshot.watchlist);
  const candidates: Protocol[] = [];

  for (const p of snapshot.protocols) {
    if (watchlistSet.has(p.slug) || (p.gecko_id === null && p.symbol === null)) {
      candidates.push(p);
    }
  }

  const scored = candidates.map(p => ({
    protocol: p,
    impliedValue: calculateImpliedValue(p)
  }));

  // Ordenamiento determinista con desempate por slug
  scored.sort((a, b) => (b.impliedValue - a.impliedValue) || a.protocol.slug.localeCompare(b.protocol.slug));

  const rows: BoardRow[] = [];
  let currentMax = Infinity;

  scored.forEach((item, index) => {
    let val = item.impliedValue;
    if (val >= currentMax) {
      val = Math.max(1, currentMax - 100);
    }
    currentMax = val;

    rows.push({
      slug: item.protocol.slug,
      name: item.protocol.name,
      rank: index + 1,
      implied_value_usd: val,
      category: item.protocol.category || 'Uncategorized',
      chains: item.protocol.chains || ['Multi-chain'],
      tvl_usd: item.protocol.tvl_usd,
      change_7d: item.protocol.change_7d || 0,
      farm_steps: generateFarmSteps(item.protocol)
    });
  });

  const boardJsonPath = path.join(OUTPUT_DIR, 'board.json');
  const boardJson = {
    updated_at: snapshot.as_of,
    total_protocols: rows.length,
    rows: rows
  };
  fs.writeFileSync(boardJsonPath, JSON.stringify(boardJson, null, 2));

  // Copiar dashboard
  const srcDash = path.join(__dirname, 'dashboard');
  const dstDash = path.join(OUTPUT_DIR, 'dashboard');
  if (fs.existsSync(srcDash)) {
    fs.cpSync(srcDash, dstDash, { recursive: true });
    const dataJsContent = `window.RADAR_DATA = ${JSON.stringify(boardJson)};`;
    fs.writeFileSync(path.join(dstDash, 'data.js'), dataJsContent);
  }

  // Copiar screenshots
  const srcScreenshots = path.join(__dirname, 'screenshots');
  const dstScreenshots = path.join(OUTPUT_DIR, 'screenshots');
  if (fs.existsSync(srcScreenshots)) {
    fs.cpSync(srcScreenshots, dstScreenshots, { recursive: true });
  }

  // Generar dossier.json
  const dossierPath = path.join(OUTPUT_DIR, 'dossier.json');
  buildDossier({
    dashboardDir: dstDash,
    screenshotsDir: dstScreenshots,
    boardJsonPath: boardJsonPath
  }, dossierPath);

  console.log(`[make.fun] Finished! Output written deterministically to ${OUTPUT_DIR}`);
}

run();
