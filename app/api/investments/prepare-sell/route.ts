import { NextRequest, NextResponse } from 'next/server';
import { PublicKey, Connection, clusterApiUrl } from '@solana/web3.js';
import { TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { buildUnsignedEtfSell } from '@/lib/solana/jupiterSwap';

const DEVNET_USDC_MINT = '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU';

async function loadParsedTokenBalances(
  connection: Connection,
  owner: PublicKey
): Promise<Map<string, bigint>> {
  const { value } = await connection.getParsedTokenAccountsByOwner(owner, {
    programId: TOKEN_PROGRAM_ID,
  });
  const byMint = new Map<string, bigint>();
  for (const { account } of value) {
    const data = account.data;
    if (typeof data !== 'object' || data === null || !('parsed' in data)) continue;
    const info = (data as { parsed: { info?: { mint?: string; tokenAmount?: { amount?: string } } } }).parsed
      ?.info;
    if (!info?.mint || info.tokenAmount?.amount === undefined) continue;
    const raw = BigInt(String(info.tokenAmount.amount));
    byMint.set(info.mint, (byMint.get(info.mint) ?? BigInt(0)) + raw);
  }
  return byMint;
}

/**
 * POST /api/investments/prepare-sell
 *
 * NON-CUSTODIAL: Builds unsigned token->SOL swap transactions for user to sign
 * No private keys are stored or used on the backend
 *
 * Flow:
 * 1. User calls this endpoint with tokens to sell
 * 2. Backend builds unsigned Jupiter swap transactions (token -> SOL)
 * 3. Returns serialized transactions to frontend
 * 4. Frontend prompts user to sign with Phantom/Solflare
 * 5. Frontend sends signed transactions to blockchain
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      userWallet,
      creatorWallet,
      tokens,
      network = 'devnet'
    } = body;

    // Validation
    if (!userWallet) {
      return NextResponse.json({ error: 'User wallet address required' }, { status: 400 });
    }
    if (!creatorWallet) {
      return NextResponse.json({ error: 'Creator wallet address required' }, { status: 400 });
    }
    if (!tokens || !Array.isArray(tokens) || tokens.length === 0) {
      return NextResponse.json({ error: 'Tokens to sell required' }, { status: 400 });
    }
    if (network !== 'devnet' && network !== 'mainnet-beta') {
      return NextResponse.json({ error: 'Invalid network' }, { status: 400 });
    }

    // Validate wallet addresses
    let userPubkey: PublicKey;
    let creatorPubkey: PublicKey;
    try {
      userPubkey = new PublicKey(userWallet);
      creatorPubkey = new PublicKey(creatorWallet);
    } catch {
      return NextResponse.json({ error: 'Invalid wallet address format' }, { status: 400 });
    }

    const sanitized: Array<{ mint: string; amount: number | string; symbol: string }> = [];

    for (const token of tokens) {
      if (!token.mint || !token.symbol) {
        return NextResponse.json({
          error: 'Each token must have mint and symbol'
        }, { status: 400 });
      }
      try {
        new PublicKey(token.mint);
        sanitized.push({
          mint: token.mint,
          amount: token.amount,
          symbol: token.symbol,
        });
      } catch {
        return NextResponse.json({
          error: `Invalid token mint address: ${token.mint}`
        }, { status: 400 });
      }
    }

    // Get connection (with fallback for mainnet)
    const isDevnet = network === 'devnet';
    const rpcUrl = isDevnet
      ? clusterApiUrl('devnet')
      : process.env.MAINNET_RPC_URL || process.env.MAINNET_RPC_FALLBACK || clusterApiUrl('mainnet-beta');
    const connection = new Connection(rpcUrl, 'confirmed');

    const balances = await loadParsedTokenBalances(connection, userPubkey).catch(() => new Map<string, bigint>());

    const tokensToSell: Array<{ mint: string; amount: number; symbol: string }> = [];

    for (const token of sanitized) {
      let amount = typeof token.amount === 'string' ? parseFloat(token.amount) : Number(token.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        const onChain = balances.get(token.mint) ?? BigInt(0);
        amount = onChain > BigInt(0) ? Number(onChain) : 0;
      }
      if (amount > 0) {
        tokensToSell.push({ mint: token.mint, amount, symbol: token.symbol });
      }
    }

    if (
      isDevnet &&
      tokensToSell.length === 0 &&
      (balances.get(DEVNET_USDC_MINT) ?? BigInt(0)) > BigInt(0)
    ) {
      const usdcRaw = balances.get(DEVNET_USDC_MINT)!;
      tokensToSell.push({
        mint: DEVNET_USDC_MINT,
        amount: Number(usdcRaw),
        symbol: 'USDC',
      });
    }

    if (tokensToSell.length === 0) {
      return NextResponse.json(
        { error: 'No token balances found in wallet for this position. Buy fills may not be recorded yet.' },
        { status: 400 }
      );
    }

    const unsignedSell = await buildUnsignedEtfSell(
      connection,
      userPubkey,
      creatorPubkey,
      tokensToSell,
      isDevnet
    );

    return NextResponse.json({
      success: true,
      ...unsignedSell,
      message: 'Sign these transactions in your wallet to complete the sale'
    });

  } catch (error: any) {
    console.error('[PrepareSell] Error building transactions:', error);
    return NextResponse.json({
      error: error.message || 'Failed to prepare sell transactions',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    }, { status: 500 });
  }
}
