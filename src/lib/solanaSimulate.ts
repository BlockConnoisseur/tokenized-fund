import type { Connection } from '@solana/web3.js';
import { Transaction, VersionedTransaction } from '@solana/web3.js';

/**
 * Simulate a fully signed transaction and throw with program logs if it would fail.
 * Preflight/send errors often return empty logs; explicit simulation usually populates them.
 */
export async function assertSignedTransactionOk(
  connection: Connection,
  tx: Transaction | VersionedTransaction,
  label: string
): Promise<void> {
  const sim =
    tx instanceof VersionedTransaction
      ? await connection.simulateTransaction(tx, {
          sigVerify: false,
          commitment: 'processed',
        })
      : await connection.simulateTransaction(tx);

  if (sim.value.err) {
    const logs =
      sim.value.logs?.filter((l): l is string => typeof l === 'string' && l.length > 0).join('\n') ||
      '(no program logs – common causes: fee payer has 0 SOL on this cluster, wrong wallet network in Phantom vs app, or blockhash expired.)';
    throw new Error(
      `[${label}] Simulation failed: ${JSON.stringify(sim.value.err)}\n\nLogs:\n${logs}`
    );
  }
}
