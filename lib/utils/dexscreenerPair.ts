/**
 * DexScreener returns many pairs per token; picking pairs[0] often yields the wrong
 * chain or an illiquid pool. Prefer Solana pairs for the requested mint with highest USD liquidity.
 */
export type DexPair = {
  chainId?: string;
  marketCap?: string | number;
  fdv?: string | number;
  priceUsd?: string | number;
  priceChange?: { h24?: string | number };
  liquidity?: { usd?: string | number };
  volume?: { h24?: string | number };
  info?: { imageUrl?: string };
  baseToken?: { address?: string; symbol?: string; name?: string; logoURI?: string };
};

export function pickBestSolanaPair(pairs: DexPair[] | undefined, tokenMint: string): DexPair | null {
  if (!pairs?.length) return null;
  const mint = tokenMint.toLowerCase();
  const solana = pairs.filter(
    (p) =>
      String(p.chainId || '').toLowerCase() === 'solana' &&
      String(p.baseToken?.address || '').toLowerCase() === mint
  );
  const pool = solana.length > 0 ? solana : pairs;

  const scored = [...pool].sort((a, b) => {
    const liq = (x: DexPair) => parseFloat(String(x.liquidity?.usd ?? 0)) || 0;
    const vol = (x: DexPair) => parseFloat(String(x.volume?.h24 ?? 0)) || 0;
    const d = liq(b) - liq(a);
    if (Math.abs(d) > 1) return d;
    return vol(b) - vol(a);
  });

  return scored[0] ?? null;
}

export function marketCapFromPair(pair: DexPair | null): number {
  if (!pair) return 0;
  const mc = parseFloat(String(pair.marketCap ?? 0));
  if (mc > 0 && !Number.isNaN(mc)) return mc;
  const fdv = parseFloat(String(pair.fdv ?? 0));
  return fdv > 0 && !Number.isNaN(fdv) ? fdv : 0;
}

export function priceChange24hFromPair(pair: DexPair | null): number {
  const v = pair?.priceChange?.h24;
  if (v === undefined || v === null) return 0;
  const n = parseFloat(String(v));
  return Number.isNaN(n) ? 0 : n;
}
