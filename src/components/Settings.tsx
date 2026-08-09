import { Wallet, Trash2, Twitter, LogOut, Loader2, Settings as SettingsIcon } from 'lucide-react';
import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useWallet } from '@solana/wallet-adapter-react';
import { Connection, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { apiGet, apiPost } from '../lib/api';
import { useNetwork } from '../contexts/NetworkContext';
import { useWalletModalUI } from '../contexts/WalletModalContext';

export function Settings() {
  const { publicKey, disconnect, connected } = useWallet();
  const { openConnect } = useWalletModalUI();
  const { rpcEndpoint } = useNetwork();
  const [xUsername, setXUsername] = useState('');
  const [isXConnected, setIsXConnected] = useState(false);
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [xLoading, setXLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeSection, setActiveSection] = useState<'wallet' | 'x-account' | 'danger'>('wallet');

  useEffect(() => {
    const fetchData = async () => {
      if (!publicKey) return;

      try {
        setLoading(true);

        // Fetch wallet balance using current network's RPC endpoint
        const connection = new Connection(rpcEndpoint);
        const bal = await connection.getBalance(publicKey);
        setBalance(bal / LAMPORTS_PER_SOL);

        // Fetch user data from database
        try {
          const userData = await apiGet<{
            success: boolean;
            user?: { x_username?: string }
          }>(`/api/users/create?walletAddress=${publicKey.toBase58()}`);

          if (userData.success && userData.user?.x_username) {
            setXUsername(userData.user.x_username);
            setIsXConnected(true);
          }
        } catch (e) {
          console.log('User not found or database not configured');
        }
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [publicKey, rpcEndpoint]);

  // Check for OAuth callback
  useEffect(() => {
    const errorParam = sessionStorage.getItem('x_oauth_error');
    const code = sessionStorage.getItem('x_oauth_code');
    const state = sessionStorage.getItem('x_oauth_state');

    if (errorParam) {
      setActiveSection('x-account');
      setError(`X OAuth error: ${errorParam}`);
      sessionStorage.removeItem('x_oauth_error');
      return;
    }

    if (code && state && publicKey) {
      setActiveSection('x-account');
      handleXOAuthCallback(code, state);
      sessionStorage.removeItem('x_oauth_code');
      sessionStorage.removeItem('x_oauth_state');
    }
  }, [publicKey]);

  const handleXOAuthCallback = async (code: string, state: string) => {
    try {
      setXLoading(true);

      // Get stored verifier from sessionStorage
      const codeVerifier = sessionStorage.getItem('x_code_verifier');
      const storedState = sessionStorage.getItem('x_state');

      if (!codeVerifier) {
        throw new Error('Missing code verifier. Please try connecting again.');
      }

      if (state !== storedState) {
        throw new Error('State mismatch. Please try connecting again.');
      }

      // Exchange code for token and get user info
      const response = await apiPost<{
        success: boolean;
        xUsername?: string;
        error?: string;
      }>('/api/auth/x/callback', {
        code,
        codeVerifier,
        state,
      });

      if (response.success && response.xUsername) {
        setXUsername(response.xUsername);
        setIsXConnected(true);
        setSuccess(`X account @${response.xUsername} connected successfully!`);

        // Clear stored OAuth data
        sessionStorage.removeItem('x_code_verifier');
        sessionStorage.removeItem('x_state');
      } else {
        throw new Error(response.error || 'Failed to connect X account');
      }
    } catch (err: any) {
      console.error('Failed to complete X OAuth:', err);
      setError(err.message || 'Failed to connect X account');

      // Clear stored OAuth data on error
      sessionStorage.removeItem('x_code_verifier');
      sessionStorage.removeItem('x_state');
    } finally {
      setXLoading(false);
    }
  };

  const truncateAddress = (address: string) => {
    return `${address.slice(0, 4)}...${address.slice(-4)}`;
  };

  const handleDisconnect = () => {
    disconnect();
  };

  const handleConnectX = async () => {
    if (!publicKey) return;

    try {
      setXLoading(true);
      setError('');

      // Get OAuth URL from backend
      const response = await apiGet<{
        success: boolean;
        authUrl?: string;
        codeVerifier?: string;
        state?: string;
        error?: string;
      }>(`/api/auth/x?walletAddress=${publicKey.toBase58()}`);

      if (response.error) {
        // If OAuth not configured, fall back to manual entry
        if (response.error.includes('not configured')) {
          const username = window.prompt('X OAuth not configured. Enter your X username manually (without @):');
          if (username && username.trim()) {
            await saveXUsername(username.trim());
          }
          return;
        }
        throw new Error(response.error);
      }

      if (response.authUrl && response.codeVerifier && response.state) {
        // Store verifier and state in sessionStorage for callback
        sessionStorage.setItem('x_code_verifier', response.codeVerifier);
        sessionStorage.setItem('x_state', response.state);

        // Redirect to X OAuth
        window.location.href = response.authUrl;
      }
    } catch (err: any) {
      console.error('Failed to initiate X OAuth:', err);
      setError(err.message || 'Failed to connect X account');
    } finally {
      setXLoading(false);
    }
  };

  const saveXUsername = async (username: string) => {
    if (!publicKey) return;

    try {
      setXLoading(true);
      setError('');

      // First ensure user exists
      await apiPost('/api/users/create', {
        walletAddress: publicKey.toBase58(),
        xUsername: username,
      });

      setXUsername(username);
      setIsXConnected(true);
      setSuccess('X username saved successfully!');

      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Failed to save X username:', err);
      setError('Failed to save X username. Please try again.');
    } finally {
      setXLoading(false);
    }
  };

  const handleDisconnectX = async () => {
    if (!publicKey) return;

    try {
      setXLoading(true);

      // Update user to remove X username
      await apiPost('/api/users/create', {
        walletAddress: publicKey.toBase58(),
        xUsername: null,
      });

      setXUsername('');
      setIsXConnected(false);
      setSuccess('X account disconnected');

      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Failed to disconnect X:', err);
      setError('Failed to disconnect X account');
    } finally {
      setXLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!publicKey) return;

    const confirmed = window.confirm(
      'Are you sure you want to delete your account? This action cannot be undone.'
    );

    if (!confirmed) return;

    try {
      setLoading(true);

      // Call delete API
      await apiPost('/api/users/delete', {
        walletAddress: publicKey.toBase58(),
      });

      // Disconnect wallet
      disconnect();

      setSuccess('Account deleted successfully');
    } catch (err) {
      console.error('Failed to delete account:', err);
      setError('Failed to delete account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 lg:px-8 py-12">
      {/* Hero Section */}
      <div className="mb-12">
        <p className="mtf-subtitle mb-1">Account</p>
        <h1 className="font-heading text-5xl tracking-tight text-mtf-text">Settings</h1>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <div className="mb-6 rounded-2xl border border-loss/50 bg-loss/10 p-4">
          <p className="text-loss">{error}</p>
        </div>
      )}
      {success && (
        <div className="mb-6 rounded-2xl border border-gain/50 bg-gain/10 p-4">
          <p className="text-gain">{success}</p>
        </div>
      )}

      {!connected ? (
        <div className="mtf-card p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-mtf-bg-muted border border-mtf-border flex items-center justify-center mx-auto mb-5">
            <Wallet className="w-6 h-6 text-mtf-text-subtle" />
          </div>
          <p className="text-mtf-text text-lg font-bold mb-1">Connect wallet</p>
          <p className="text-xs text-mtf-text-subtle mb-6">Manage wallet settings and connect X</p>
          <button
            onClick={openConnect}
            className="mtf-btn-primary px-5 py-2.5 text-sm"
          >
            Connect Wallet
          </button>
        </div>
      ) : (
        <div className="flex gap-8">
          {/* Sidebar */}
          <div className="w-48 shrink-0">
            <nav className="space-y-1">
              <button
                onClick={() => setActiveSection('wallet')}
                className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg text-left transition-all ${
                  activeSection === 'wallet'
                    ? 'bg-mtf-bg-muted text-mtf-text'
                    : 'text-mtf-text-muted hover:text-mtf-text hover:bg-mtf-bg-muted'
                }`}
              >
                <Wallet className="w-4 h-4" />
                Wallet
              </button>
              <button
                onClick={() => setActiveSection('x-account')}
                className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg text-left transition-all ${
                  activeSection === 'x-account'
                    ? 'bg-mtf-bg-muted text-mtf-text'
                    : 'text-mtf-text-muted hover:text-mtf-text hover:bg-mtf-bg-muted'
                }`}
              >
                <Twitter className="w-4 h-4" />
                X Account
              </button>
              <button
                onClick={() => setActiveSection('danger')}
                className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg text-left transition-all ${
                  activeSection === 'danger'
                    ? 'bg-loss/20 text-loss'
                    : 'text-loss/60 hover:text-loss hover:bg-loss/10'
                }`}
              >
                <Trash2 className="w-4 h-4" />
                Danger Zone
              </button>
            </nav>
          </div>

          {/* Content */}
          <div className="flex-1">
            {/* Wallet Section */}
            {activeSection === 'wallet' && (
              <div className="rounded-2xl border border-mtf-border backdrop-blur-sm p-8">
                <div className="flex items-center gap-2 mb-6">
                  <Wallet className="w-6 h-6 text-mtf-text" />
                  <h3 className="text-2xl">Wallet</h3>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-5 rounded-lg border border-mtf-border">
                    <div className="space-y-1">
                      <p className="text-sm text-mtf-text">Connected Wallet</p>
                      <p className="text-lg">{publicKey ? truncateAddress(publicKey.toBase58()) : 'Not connected'}</p>
                    </div>
                    <button
                      onClick={handleDisconnect}
                      className="px-5 py-2.5 rounded-lg border border-loss/30 bg-loss/10 text-loss hover:bg-loss/20 transition-all flex items-center gap-2"
                    >
                      <LogOut className="w-4 h-4" />
                      Disconnect
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-5 rounded-2xl border border-mtf-border">
                    <div className="space-y-1">
                      <p className="text-sm text-mtf-text">Wallet Balance (Mainnet)</p>
                      <p className="text-lg">
                        {loading ? 'Loading...' : balance !== null ? `${balance.toFixed(4)} SOL` : 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* X Account Section */}
            {activeSection === 'x-account' && (
              <div className="rounded-2xl border border-mtf-border backdrop-blur-sm p-8">
                <div className="flex items-center gap-2 mb-6">
                  <Twitter className="w-6 h-6 text-mtf-text" />
                  <h3 className="text-2xl">X Account</h3>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-5 rounded-2xl border border-mtf-border">
                    <div className="flex-1">
                      <p className="text-lg">X (Twitter) Account</p>
                      <p className="text-sm text-mtf-text mt-1">
                        {isXConnected ? (
                          <>Connected as <span className="text-mtf-text">@{xUsername}</span></>
                        ) : (
                          'Link your X account to appear on the leaderboard'
                        )}
                      </p>
                    </div>
                    {xLoading ? (
                      <div className="px-5 py-2.5">
                        <Loader2 className="w-5 h-5 animate-spin text-mtf-text-muted" />
                      </div>
                    ) : isXConnected ? (
                      <button
                        onClick={handleDisconnectX}
                        className="px-5 py-2.5 rounded-lg border border-loss/30 bg-loss/10 text-loss hover:bg-loss/20 transition-all"
                      >
                        Disconnect
                      </button>
                    ) : (
                      <button
                        onClick={handleConnectX}
                        className="mtf-btn-secondary px-5 py-2.5 text-sm"
                      >
                        <Twitter className="w-4 h-4" />
                        Connect X
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-mtf-text-muted px-2">
                    Connecting your X account allows you to appear on leaderboards and share your fund performance.
                  </p>
                </div>
              </div>
            )}

            {/* Danger Zone Section */}
            {activeSection === 'danger' && (
              <div className="rounded-2xl border border-loss/30 backdrop-blur-sm p-8">
                <div className="flex items-center gap-2 mb-6">
                  <Trash2 className="w-6 h-6 text-loss" />
                  <h3 className="text-2xl text-loss">Danger Zone</h3>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-5 rounded-2xl border border-loss/20">
                    <div className="flex-1">
                      <p className="text-lg text-mtf-text">Permanently Delete Account</p>
                      <p className="text-sm text-mtf-text mt-1">
                        This action cannot be undone. All your data will be permanently deleted.
                      </p>
                    </div>
                    <button
                      onClick={handleDeleteAccount}
                      disabled={loading}
                      className="px-5 py-2.5 rounded-lg border border-loss/50 bg-loss/20 text-loss hover:bg-loss/30 hover:border-loss transition-all disabled:opacity-50"
                    >
                      {loading ? 'Deleting...' : 'Delete Account'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
