/**
 * useEtfTransaction Hook
 *
 * NON-CUSTODIAL: Handles signing and sending ETF transactions
 * User signs transactions directly with their connected wallet (Phantom, Solflare, etc.)
 *
 * Flow:
 * 1. Call preparePurchase/prepareSell to get unsigned transactions from backend
 * 2. Call executePurchase/executeSell to sign with wallet and send to blockchain
 * 3. Tokens go directly to/from user's wallet
 */

import { useState, useCallback } from 'react';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import {
  Transaction,
  VersionedTransaction,
  SendTransactionError,
  LAMPORTS_PER_SOL,
} from '@solana/web3.js';
import { Buffer } from 'buffer';
import { assertSignedTransactionOk } from '../lib/solanaSimulate';

async function formatSolanaSendError(connection: any, err: unknown): Promise<string> {
  if (err instanceof SendTransactionError) {
    let logLines: string[] = [];
    try {
      const logs = await err.getLogs(connection);
      if (logs?.length) {
        logLines = logs.filter((l): l is string => typeof l === 'string' && l.length > 0);
      }
    } catch {
      /* ignore log fetch failures */
    }
    let msg = err.message || 'Transaction failed';
    if (
      msg.includes('no record of a prior credit') ||
      /insufficient funds/i.test(msg) ||
      /attempt to debit/i.test(msg)
    ) {
      msg +=
        ' — Usually: this wallet has no SOL on the network the app is using (check Phantom settings match Devnet/Mainnet), or the balance is too small for this purchase plus all swap transactions.';
    }
    if (logLines.length) {
      msg += `\n\nProgram logs:\n${logLines.slice(-40).join('\n')}`;
    }
    return msg;
  }
  if (err instanceof Error) return err.message;
  return String(err);
}

// Helper to check if error is due to expired blockhash
const isBlockhashExpiredError = (error: any): boolean => {
  const message = error?.message?.toLowerCase() || '';
  return message.includes('block height exceeded') ||
         message.includes('blockhash not found') ||
         message.includes('has expired');
};

// Helper to check if user cancelled the transaction
const isUserCancelledError = (error: any): boolean => {
  const message = error?.message?.toLowerCase() || '';
  return message.includes('user rejected') ||
         message.includes('user cancelled') ||
         message.includes('user denied') ||
         message.includes('rejected the request') ||
         message.includes('transaction cancelled');
};

// Fetch a fresh swap transaction from the API
const fetchFreshSwapTransaction = async (
  userWallet: string,
  inputMint: string,
  outputMint: string,
  amount: number, // lamports
  network: string
): Promise<string> => {
  const response = await fetch('/api/investments/swap', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userWallet,
      inputMint,
      outputMint,
      amount,
      network,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch swap transaction');
  }

  const data = await response.json();
  return data.transaction;
};

// Helper to send swap transaction with retry by fetching fresh transaction
const sendSwapWithRetry = async (
  connection: any,
  signTransaction: any,
  swap: UnsignedSwapTransaction,
  publicKey: any,
  network: string,
  maxRetries: number = 2
): Promise<string> => {
  let lastError: any;
  const SOL_MINT = 'So11111111111111111111111111111111111111112';
  const lamports = Math.floor(swap.inputAmount * 1000000000); // SOL to lamports

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      // For first attempt, use the pre-built transaction
      // For retries, fetch a fresh transaction from API
      let txBase64 = swap.transaction;

      if (attempt > 0) {
        txBase64 = await fetchFreshSwapTransaction(
          publicKey.toBase58(),
          SOL_MINT,
          swap.outputMint,
          lamports,
          network
        );
      }

      const txBuffer = Buffer.from(txBase64, 'base64');

      let signedTx: Transaction | VersionedTransaction;

      try {
        const versionedTx = VersionedTransaction.deserialize(txBuffer);
        signedTx = await signTransaction(versionedTx as any);
      } catch (firstErr: any) {
        if (isUserCancelledError(firstErr)) {
          throw new Error('Transaction cancelled by user');
        }
        const legacyTx = Transaction.from(txBuffer);
        const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
        legacyTx.feePayer = publicKey;
        legacyTx.recentBlockhash = blockhash;
        legacyTx.lastValidBlockHeight = lastValidBlockHeight;
        signedTx = await signTransaction(legacyTx);
      }

      await assertSignedTransactionOk(connection, signedTx, `swap:${swap.tokenSymbol}`);

      const serializedTx =
        signedTx instanceof VersionedTransaction
          ? signedTx.serialize()
          : (signedTx as Transaction).serialize();

      const signature = await connection.sendRawTransaction(serializedTx, {
        skipPreflight: false,
        maxRetries: 3,
      });

      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
      await connection.confirmTransaction({
        signature,
        blockhash,
        lastValidBlockHeight,
      }, 'confirmed');

      return signature;
    } catch (error: any) {
      lastError = error;

      // Check if user cancelled - don't retry
      if (isUserCancelledError(error)) {
        throw new Error('Transaction cancelled by user');
      }

      // If blockhash expired and we have retries left, fetch fresh transaction
      if (isBlockhashExpiredError(error) && attempt < maxRetries) {
        continue;
      }

      throw error;
    }
  }

  throw lastError;
};

// Types matching backend response
interface UnsignedSwapTransaction {
  transaction: string;
  inputMint: string;
  outputMint: string;
  inputAmount: number;
  expectedOutputAmount: number;
  priceImpactPct: string;
  tokenSymbol: string;
  tokenWeight: number;
}

interface FeeTransaction {
  transaction: string;
  creatorFee: number;
  devFee: number;
  totalFee: number;
}

interface ProgramTransaction {
  transaction: string;
  etfPda: string;
  description: string;
}

interface UnsignedEtfPurchase {
  programTransaction?: ProgramTransaction; // Calls buy_etf on the program (shows on Solscan)
  feeTransaction?: FeeTransaction; // Only present if programTransaction is not (old ETFs)
  swapTransactions: UnsignedSwapTransaction[];
  totalSolAmount: number;
  solAfterFees: number;
  userWallet: string;
  creatorWallet: string;
  etfPda?: string;
  network: 'devnet' | 'mainnet-beta';
}

interface UnsignedEtfSell {
  swapTransactions: UnsignedSwapTransaction[];
  feeTransaction?: FeeTransaction;
  totalExpectedSol: number;
  userWallet: string;
  network: 'devnet' | 'mainnet-beta';
}

export interface TransactionResult {
  success: boolean;
  signatures: string[];
  error?: string;
}

export interface UseEtfTransactionReturn {
  isLoading: boolean;
  currentStep: string;
  progress: number;
  error: string | null;
  preparePurchase: (params: PreparePurchaseParams) => Promise<UnsignedEtfPurchase | null>;
  executePurchase: (purchase: UnsignedEtfPurchase) => Promise<TransactionResult>;
  prepareSell: (params: PrepareSellParams) => Promise<UnsignedEtfSell | null>;
  executeSell: (sell: UnsignedEtfSell) => Promise<TransactionResult>;
  reset: () => void;
}

interface PreparePurchaseParams {
  etfId: string;
  solAmount: number;
  creatorWallet: string;
  tokens: Array<{ address: string; symbol: string; weight: number }>;
  network?: 'devnet' | 'mainnet-beta';
}

interface PrepareSellParams {
  creatorWallet: string;
  tokens: Array<{ mint: string; amount: number; symbol: string }>;
  network?: 'devnet' | 'mainnet-beta';
}

export function useEtfTransaction(): UseEtfTransactionReturn {
  const { publicKey, signTransaction, signAllTransactions } = useWallet();
  const { connection } = useConnection();

  const [isLoading, setIsLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState('');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const reset = useCallback(() => {
    setIsLoading(false);
    setCurrentStep('');
    setProgress(0);
    setError(null);
  }, []);

  const preparePurchase = useCallback(async (
    params: PreparePurchaseParams
  ): Promise<UnsignedEtfPurchase | null> => {
    if (!publicKey) {
      setError('Wallet not connected');
      return null;
    }

    setIsLoading(true);
    setCurrentStep('Preparing transactions...');
    setProgress(10);
    setError(null);

    try {
      const response = await fetch('/api/investments/prepare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          etfId: params.etfId,
          solAmount: params.solAmount,
          userWallet: publicKey.toBase58(),
          creatorWallet: params.creatorWallet,
          tokens: params.tokens,
          network: params.network || 'devnet',
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to prepare transactions');
      }

      setProgress(30);
      setCurrentStep('Ready for signing');
      return data as UnsignedEtfPurchase;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [publicKey]);

  const executePurchase = useCallback(async (
    purchase: UnsignedEtfPurchase
  ): Promise<TransactionResult> => {
    if (!publicKey || !signTransaction || !signAllTransactions) {
      return { success: false, signatures: [], error: 'Wallet not connected or does not support signing' };
    }

    setIsLoading(true);
    setError(null);
    const signatures: string[] = [];

    try {
      const lamports = await connection.getBalance(publicKey);
      const solBalance = lamports / LAMPORTS_PER_SOL;
      const swapN = purchase.swapTransactions?.length ?? 0;
      const txFeeBuffer = 0.03 + swapN * 0.008;
      const minRecommended = purchase.totalSolAmount + txFeeBuffer;
      if (solBalance < minRecommended) {
        const msg =
          `Insufficient SOL: need about ${minRecommended.toFixed(3)} SOL (purchase + ~${swapN} swap tx fees) ` +
          `(wallet has ${solBalance.toFixed(4)} SOL on this RPC). Use the same network in your wallet as in the app (devnet vs mainnet).`;
        setError(msg);
        return { success: false, signatures: [], error: msg };
      }

      // Step 1: Sign and send program transaction (registers on-chain, shows on Solscan)
      if (purchase.programTransaction) {
        setCurrentStep('Sign program transaction (registers purchase on-chain)...');
        setProgress(20);

        const programTx = Transaction.from(Buffer.from(purchase.programTransaction.transaction, 'base64'));
        programTx.feePayer = publicKey;

        const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
        programTx.recentBlockhash = blockhash;
        programTx.lastValidBlockHeight = lastValidBlockHeight;

        try {
          const signedProgramTx = await signTransaction(programTx);
          await assertSignedTransactionOk(connection, signedProgramTx, 'program');
          const programSignature = await connection.sendRawTransaction(signedProgramTx.serialize());
          await connection.confirmTransaction({
            signature: programSignature,
            blockhash,
            lastValidBlockHeight,
          }, 'confirmed');

          signatures.push(programSignature);
        } catch (programError: any) {
          console.error('[ETF Purchase] Program transaction failed:', programError);
          // Check if user rejected/cancelled the transaction
          const errorMessage = programError?.message?.toLowerCase() || '';
          if (errorMessage.includes('user rejected') ||
              errorMessage.includes('user cancelled') ||
              errorMessage.includes('user denied') ||
              errorMessage.includes('rejected the request')) {
            throw new Error('Transaction cancelled by user');
          }
          // Continue with fee + swaps even if program tx fails for other reasons
        }
      }

      // Step 2: Sign and send fee transaction (only if present - old ETFs without on-chain program)
      // If programTransaction exists, fees are already handled by the smart contract
      if (purchase.feeTransaction) {
        setCurrentStep('Sign fee transaction in your wallet...');
        setProgress(35);

        const feeTx = Transaction.from(Buffer.from(purchase.feeTransaction.transaction, 'base64'));
        feeTx.feePayer = publicKey;

        const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
        feeTx.recentBlockhash = blockhash;
        feeTx.lastValidBlockHeight = lastValidBlockHeight;

        try {
          const signedFeeTx = await signTransaction(feeTx);
          await assertSignedTransactionOk(connection, signedFeeTx, 'fees');
          const feeSignature = await connection.sendRawTransaction(signedFeeTx.serialize());
          await connection.confirmTransaction({
            signature: feeSignature,
            blockhash,
            lastValidBlockHeight,
          }, 'confirmed');

          signatures.push(feeSignature);
        } catch (feeError: any) {
          console.error('[ETF Purchase] Fee transaction failed:', feeError);
          // Check if user rejected/cancelled the transaction
          const errorMessage = feeError?.message?.toLowerCase() || '';
          if (errorMessage.includes('user rejected') ||
              errorMessage.includes('user cancelled') ||
              errorMessage.includes('user denied') ||
              errorMessage.includes('rejected the request')) {
            throw new Error('Transaction cancelled by user');
          }
          throw feeError; // Re-throw other errors
        }
      }
      setProgress(45);

      // Step 3: Sign and send swap transactions with retry on blockhash expiry
      const totalSwaps = purchase.swapTransactions.length;
      let successfulSwaps = 0;

      for (let i = 0; i < totalSwaps; i++) {
        const swap = purchase.swapTransactions[i];
        setCurrentStep(`Sign swap ${i + 1}/${totalSwaps}: ${swap.tokenSymbol}...`);
        setProgress(45 + ((i / totalSwaps) * 50));

        try {
          // Use retry helper which fetches fresh transactions on blockhash expiry
          const swapSignature = await sendSwapWithRetry(
            connection,
            signTransaction,
            swap,
            publicKey,
            purchase.network,
            2 // max retries
          );

          signatures.push(swapSignature);
          successfulSwaps++;
        } catch (swapError: any) {
          console.error(`Swap ${i + 1} failed:`, swapError);
          // Check if user cancelled
          if (isUserCancelledError(swapError)) {
            throw new Error('Transaction cancelled by user');
          }
          // Continue with other swaps for non-cancellation errors
        }
      }

      // Only mark as success if at least one swap was confirmed
      if (successfulSwaps === 0 && totalSwaps > 0) {
        throw new Error('All swap transactions failed');
      }

      setProgress(100);
      setCurrentStep('Purchase complete!');

      return {
        success: true,
        signatures,
      };
    } catch (err: any) {
      console.error('Purchase execution failed:', err);
      const errorMessage = await formatSolanaSendError(connection, err);

      setError(errorMessage);
      return {
        success: false,
        signatures,
        error: errorMessage,
      };
    } finally {
      setIsLoading(false);
    }
  }, [publicKey, signTransaction, signAllTransactions, connection]);

  const prepareSell = useCallback(async (
    params: PrepareSellParams
  ): Promise<UnsignedEtfSell | null> => {
    if (!publicKey) {
      setError('Wallet not connected');
      return null;
    }

    setIsLoading(true);
    setCurrentStep('Preparing sell transactions...');
    setProgress(10);
    setError(null);

    try {
      const response = await fetch('/api/investments/prepare-sell', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userWallet: publicKey.toBase58(),
          creatorWallet: params.creatorWallet,
          tokens: params.tokens,
          network: params.network || 'devnet',
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to prepare sell transactions');
      }

      setProgress(30);
      setCurrentStep('Ready for signing');
      return data as UnsignedEtfSell;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [publicKey]);

  const executeSell = useCallback(async (
    sell: UnsignedEtfSell
  ): Promise<TransactionResult> => {
    if (!publicKey || !signTransaction) {
      return { success: false, signatures: [], error: 'Wallet not connected' };
    }

    setIsLoading(true);
    setError(null);
    const signatures: string[] = [];

    try {
      const totalSwaps = sell.swapTransactions.length;
      let successfulSwaps = 0;

      for (let i = 0; i < totalSwaps; i++) {
        const swap = sell.swapTransactions[i];
        setCurrentStep(`Selling ${swap.tokenSymbol} (${i + 1}/${totalSwaps})...`);
        setProgress(10 + ((i / totalSwaps) * 70));

        try {
          // For sell, we can use a simpler approach since we have the transaction already
          const txBuffer = Buffer.from(swap.transaction, 'base64');

          let signedTx: Transaction | VersionedTransaction;

          try {
            const versionedTx = VersionedTransaction.deserialize(txBuffer);
            signedTx = await signTransaction(versionedTx as any);
          } catch (firstErr: any) {
            if (isUserCancelledError(firstErr)) {
              throw new Error('Transaction cancelled by user');
            }
            const legacyTx = Transaction.from(txBuffer);
            const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
            legacyTx.feePayer = publicKey;
            legacyTx.recentBlockhash = blockhash;
            legacyTx.lastValidBlockHeight = lastValidBlockHeight;
            signedTx = await signTransaction(legacyTx);
          }

          await assertSignedTransactionOk(connection, signedTx, `sell-swap:${swap.tokenSymbol}`);

          const serializedTx =
            signedTx instanceof VersionedTransaction
              ? signedTx.serialize()
              : (signedTx as Transaction).serialize();

          const swapSignature = await connection.sendRawTransaction(serializedTx, {
            skipPreflight: false,
            maxRetries: 3,
          });

          const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
          await connection.confirmTransaction({
            signature: swapSignature,
            blockhash,
            lastValidBlockHeight,
          }, 'confirmed');

          signatures.push(swapSignature);
          successfulSwaps++;
        } catch (swapError: any) {
          console.error(`Sell swap ${i + 1} failed:`, swapError);
          // Check if user cancelled
          if (isUserCancelledError(swapError)) {
            throw new Error('Transaction cancelled by user');
          }
          // Continue with other swaps for non-cancellation errors
        }
      }

      // Only mark as success if at least one swap was confirmed
      if (successfulSwaps === 0 && totalSwaps > 0) {
        throw new Error('All sell transactions failed');
      }

      // Sign and send fee transaction if present
      if (sell.feeTransaction) {
        setCurrentStep('Paying fees...');
        setProgress(85);

        const feeTx = Transaction.from(Buffer.from(sell.feeTransaction.transaction, 'base64'));
        feeTx.feePayer = publicKey;

        const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
        feeTx.recentBlockhash = blockhash;
        feeTx.lastValidBlockHeight = lastValidBlockHeight;

        try {
          const signedFeeTx = await signTransaction(feeTx);
          await assertSignedTransactionOk(connection, signedFeeTx, 'sell-fees');
          const feeSignature = await connection.sendRawTransaction(signedFeeTx.serialize());
          await connection.confirmTransaction({
            signature: feeSignature,
            blockhash,
            lastValidBlockHeight,
          }, 'confirmed');

          signatures.push(feeSignature);
        } catch (feeError: any) {
          console.error('[ETF Sell] Fee transaction failed:', feeError);
          // Check if user rejected/cancelled the transaction
          const errorMessage = feeError?.message?.toLowerCase() || '';
          if (errorMessage.includes('user rejected') ||
              errorMessage.includes('user cancelled') ||
              errorMessage.includes('user denied') ||
              errorMessage.includes('rejected the request')) {
            throw new Error('Transaction cancelled by user');
          }
          throw feeError; // Re-throw other errors
        }
      }

      setProgress(100);
      setCurrentStep('Sell complete!');

      return {
        success: true,
        signatures,
      };
    } catch (err: any) {
      console.error('Sell execution failed:', err);
      const msg = await formatSolanaSendError(connection, err);
      setError(msg);
      return {
        success: false,
        signatures,
        error: msg,
      };
    } finally {
      setIsLoading(false);
    }
  }, [publicKey, signTransaction, connection]);

  return {
    isLoading,
    currentStep,
    progress,
    error,
    preparePurchase,
    executePurchase,
    prepareSell,
    executeSell,
    reset,
  };
}
