type JsonRpcRequest = {
  jsonrpc: '2.0';
  id: string | number;
  method: string;
  params?: any;
};

type JsonRpcResponse<T> = {
  jsonrpc: '2.0';
  id: string | number;
  result?: T;
  error?: { code: number; message: string; data?: any };
};

export type HeliusAsset = {
  id: string;
  content?: {
    metadata?: { name?: string; symbol?: string };
    links?: { image?: string };
  };
  token_info?: {
    decimals?: number;
    symbol?: string;
    supply?: number;
  };
};

async function jsonRpc<T>(rpcUrl: string, method: string, params?: any): Promise<T> {
  const payload: JsonRpcRequest = {
    jsonrpc: '2.0',
    id: Date.now(),
    method,
    params,
  };

  const res = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await res.json()) as JsonRpcResponse<T>;

  if (!res.ok) {
    throw new Error(data.error?.message || `Helius RPC error (${res.status})`);
  }

  if (data.error) {
    throw new Error(data.error.message || 'Helius RPC error');
  }

  if (data.result === undefined) {
    throw new Error('Helius RPC returned empty result');
  }

  return data.result;
}

export async function heliusGetAsset(rpcUrl: string, id: string): Promise<HeliusAsset> {
  return jsonRpc<HeliusAsset>(rpcUrl, 'getAsset', { id });
}

export async function heliusGetAssetBatch(rpcUrl: string, ids: string[]): Promise<HeliusAsset[]> {
  return jsonRpc<HeliusAsset[]>(rpcUrl, 'getAssetBatch', { ids });
}

export type TokenInfo = {
  address: string;
  name?: string;
  symbol?: string;
  image?: string;
  decimals?: number;
  supply?: number;
};

export function assetToTokenInfo(asset: HeliusAsset): TokenInfo {
  return {
    address: asset.id,
    name: asset.content?.metadata?.name,
    symbol: asset.content?.metadata?.symbol || asset.token_info?.symbol,
    image: asset.content?.links?.image,
    decimals: asset.token_info?.decimals,
    supply: asset.token_info?.supply,
  };
}

export function normalizeTokenSupply(info: TokenInfo): number | null {
  if (typeof info.supply !== 'number' || !isFinite(info.supply) || info.supply <= 0) return null;
  const decimals = typeof info.decimals === 'number' && isFinite(info.decimals) ? info.decimals : null;
  if (decimals === null) return info.supply;

  // Heuristic:
  // - If supply is extremely large, it's likely raw base units and must be divided by 10^decimals.
  // - If it's already within a plausible token count range, keep as-is.
  const maybeRaw = info.supply > 1e12;
  if (!maybeRaw) return info.supply;

  const denom = Math.pow(10, Math.max(0, Math.min(18, decimals)));
  const ui = info.supply / denom;
  return isFinite(ui) && ui > 0 ? ui : info.supply;
}
