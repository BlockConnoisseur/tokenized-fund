import { NextRequest, NextResponse } from 'next/server';
import { getDatabasePool } from '@/lib/database/connection';

/**
 * POST /api/investments/record
 *
 * Records a non-custodial investment after the user has successfully signed
 * and sent transactions from their wallet.
 *
 * This is called AFTER executePurchase() succeeds in the frontend.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      etfId,
      userId,
      solAmount,
      tokens,
      signatures,
      network = 'devnet',
    } = body;

    // Validation
    if (!etfId) {
      return NextResponse.json({ error: 'ETF ID required' }, { status: 400 });
    }
    if (!userId) {
      return NextResponse.json({ error: 'User ID (wallet address) required' }, { status: 400 });
    }
    if (!solAmount || typeof solAmount !== 'number' || solAmount <= 0) {
      return NextResponse.json({ error: 'Valid SOL amount required' }, { status: 400 });
    }
    if (!tokens || !Array.isArray(tokens) || tokens.length === 0) {
      return NextResponse.json({ error: 'Tokens array required' }, { status: 400 });
    }
    if (!signatures || !Array.isArray(signatures) || signatures.length === 0) {
      return NextResponse.json({ error: 'Transaction signatures required' }, { status: 400 });
    }

    const pool = getDatabasePool();
    if (!pool) {
      return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
    }

    // Get ETF details
    const etfResult = await pool.query(
      'SELECT * FROM etf_listings WHERE id = $1 AND network = $2',
      [etfId, network]
    );

    if (etfResult.rows.length === 0) {
      return NextResponse.json({ error: 'ETF not found' }, { status: 404 });
    }

    const etf = etfResult.rows[0];

    // Calculate fees (1% total - 0.5% creator + 0.5% platform)
    const listerFee = solAmount * 0.005;
    const solAfterFees = solAmount - listerFee;

    // Weighted reference MC at purchase (prefer live MC from client, else listing snapshot)
    const purchaseWeightedMc = tokens.reduce((sum: number, token: any) => {
      const mc =
        token.current_market_cap ??
        token.market_cap ??
        0;
      return sum + Number(mc) * (Number(token.weight) / 100);
    }, 0);

    const purchase24hChange = tokens.reduce((sum: number, token: any) => {
      return sum + (token.price_change_24h || 0) * (token.weight / 100);
    }, 0);

    // Start transaction
    const client = await pool.connect();
    let investmentId;

    try {
      await client.query('BEGIN');

      // Ensure user exists (upsert)
      await client.query(
        `INSERT INTO users (wallet_address, protocol_sol_balance)
         VALUES ($1, 0)
         ON CONFLICT (wallet_address) DO NOTHING`,
        [userId]
      );

      // Calculate total tokens received (sum of amounts)
      const tokensReceived = tokens.reduce((sum: number, t: any) => sum + (t.amount || 0), 0);

      // Insert investment record
      const investmentResult = await client.query(
        `INSERT INTO investments (
          user_id, etf_id, sol_amount, sol_invested, purchase_mc,
          purchase_24h_change, tokens_purchased, entry_market_cap, tokens_received, is_sold, network
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, FALSE, $10)
        RETURNING *`,
        [
          userId,
          etfId,
          solAmount,
          solAfterFees,
          purchaseWeightedMc,
          purchase24hChange,
          JSON.stringify(tokens.map((t: any) => ({
            mint: t.address,
            actualMint: t.actualMint || t.address,
            symbol: t.symbol,
            amount: t.amount || 0,
            weight: t.weight,
          }))),
          purchaseWeightedMc,
          tokensReceived,
          network,
        ]
      );

      investmentId = investmentResult.rows[0].id;

      // Insert swap records
      for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];
        const signature = signatures[i] || signatures[0]; // Use first signature if not enough

        await client.query(
          `INSERT INTO investment_swaps (
            investment_id, token_mint, actual_mint, token_symbol, token_name,
            weight, sol_amount, token_amount, tx_signature,
            swap_type, is_devnet_mock
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'buy', $10)`,
          [
            investmentId,
            token.address,
            token.actualMint || token.address,
            token.symbol,
            token.name || token.symbol,
            token.weight,
            solAfterFees * (token.weight / 100),
            token.amount || 0,
            signature,
            network === 'devnet',
          ]
        );
      }

      // Update ETF stats
      await client.query(
        `UPDATE etf_listings
         SET total_volume = COALESCE(total_volume, 0) + $1
         WHERE id = $2`,
        [solAmount, etfId]
      );

      // Record lister fee
      await client.query(
        `INSERT INTO fees (etf_id, lister_fee, platform_fee, paid_out)
         VALUES ($1, $2, 0, FALSE)`,
        [etfId, listerFee]
      );

      await client.query('COMMIT');

    } catch (dbError: any) {
      await client.query('ROLLBACK');
      console.error('[Record Investment] Database error:', dbError);
      throw dbError;
    } finally {
      client.release();
    }

    return NextResponse.json({
      success: true,
      investmentId,
      solInvested: solAfterFees,
      purchaseMC: purchaseWeightedMc,
    });

  } catch (error: any) {
    console.error('[Record Investment] Error:', error);
    return NextResponse.json({
      error: error.message || 'Failed to record investment',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    }, { status: 500 });
  }
}
