/**
 * Pure validation for ETF creation (pre-DB). Mirrors checks in app/api/etfs/create/route.ts.
 */

import { PublicKey } from '@solana/web3.js';

export const MAX_TOKENS_PER_ETF = 10;

export type EtfCreatePayload = {
  name?: unknown;
  tokens?: unknown;
  userId?: unknown;
  network?: unknown;
};

export type ValidatedEtfCreate =
  | { ok: true; name: string; network: 'devnet' | 'mainnet-beta'; tokenPubkeys: PublicKey[] }
  | { ok: false; error: string };

export function validateEtfCreateRequest(payload: EtfCreatePayload): ValidatedEtfCreate {
  const { name, tokens, userId, network = 'devnet' } = payload;

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return { ok: false, error: 'ETF name is required' };
  }

  if (!tokens || !Array.isArray(tokens) || tokens.length === 0) {
    return { ok: false, error: 'At least one token is required' };
  }

  if (tokens.length > MAX_TOKENS_PER_ETF) {
    return { ok: false, error: `Maximum ${MAX_TOKENS_PER_ETF} tokens allowed` };
  }

  if (!userId || typeof userId !== 'string') {
    return { ok: false, error: 'User ID required' };
  }

  if (network !== 'devnet' && network !== 'mainnet-beta') {
    return { ok: false, error: 'Invalid network. Must be devnet or mainnet-beta' };
  }

  const tokenPubkeys: PublicKey[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i] as { address?: string };
    if (!t?.address || typeof t.address !== 'string') {
      return { ok: false, error: `Token ${i + 1} missing address` };
    }
    try {
      tokenPubkeys.push(new PublicKey(t.address.trim()));
    } catch {
      return { ok: false, error: `Token ${i + 1} has invalid address` };
    }
  }

  return { ok: true, name: name.trim(), network, tokenPubkeys };
}
