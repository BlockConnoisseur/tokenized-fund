import { useState, useEffect } from 'react';
import { Twitter, TrendingUp, TrendingDown, Trophy, Medal } from 'lucide-react';
import { motion } from 'motion/react';
import { apiGet } from '../lib/api';
import type { LeaderboardResponse, LeaderboardEntry } from '../types';
import { useNetwork } from '../contexts/NetworkContext';

interface LeaderboardProps {
  onNavigate: (tab: string, data?: any) => void;
}

export function Leaderboard({ onNavigate }: LeaderboardProps) {
  const { network } = useNetwork();
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await apiGet<LeaderboardResponse>(
          `/api/leaderboard?network=${network}`
        );
        if (data.success && Array.isArray(data.leaderboard)) {
          setLeaderboard(data.leaderboard);
        } else {
          setLeaderboard([]);
        }
      } catch (error) {
        console.error('Failed to fetch leaderboard:', error);
        setError((error as any)?.message || 'Failed to load leaderboard');
        setLeaderboard([]);
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, [network]);

  const topThree = leaderboard.slice(0, 3);
  const restOfLeaderboard = leaderboard.slice(3);

  const handleETFClick = (etfId: string) => {
    onNavigate('etf-detail', { etfId });
  };

  const renderUser = (entry: LeaderboardEntry, textSize: string = 'text-lg') => {
    const hasTwitter = !!entry.twitter_handle;
    const displayName = hasTwitter
      ? `@${entry.twitter_handle}`
      : entry.user_id?.slice(0, 8) || 'Unknown';

    return (
      <div className="flex items-center gap-2 justify-center">
        <span className={`${textSize} text-white`}>{displayName}</span>
        {hasTwitter && (
          <a
            href={`https://x.com/${entry.twitter_handle}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="text-white/60 hover:text-white transition-colors"
          >
            <Twitter className="w-4 h-4" />
          </a>
        )}
      </div>
    );
  };

  const renderUserRow = (entry: LeaderboardEntry) => {
    const hasTwitter = !!entry.twitter_handle;
    const displayName = hasTwitter
      ? `@${entry.twitter_handle}`
      : entry.user_id?.slice(0, 12) || 'Unknown';

    return (
      <div className="flex items-center gap-2">
        <span className="text-white">{displayName}</span>
        {hasTwitter && (
          <a
            href={`https://x.com/${entry.twitter_handle}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="text-white/60 hover:text-white transition-colors"
          >
            <Twitter className="w-4 h-4" />
          </a>
        )}
      </div>
    );
  };

  return (
    <div className="p-6">
      {/* Header */}
      <motion.div
        className="flex items-center justify-between mb-6"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div>
          <h1 className="text-2xl font-semibold mb-1 flex items-center gap-2">
            <Trophy className="w-6 h-6 text-yellow-400" />
            Leaderboard
          </h1>
          <p className="text-sm text-white/50">Top Tokenized Funds ranked by return since listing</p>
        </div>
      </motion.div>

      {error && (
        <div className="mb-6 rounded-2xl border border-red-500/20 bg-red-500/10 p-4">
          <p className="text-red-300 text-sm">{error}</p>
        </div>
      )}

      {/* Top 3 Podium */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {/* Second Place */}
        <div className="rounded-2xl border border-white/[0.07] bg-[#0d0d14] p-6 text-center">
          <p className="text-xs font-bold text-white/40 uppercase tracking-widest mb-2">#2 Silver</p>
          {loading ? (
            <p className="text-white/40">Loading...</p>
          ) : topThree[1] ? (
            <>
              {renderUser(topThree[1], 'text-lg')}
              <p className="text-xs text-white/50 mt-1">{topThree[1].etf_name || 'Unknown Fund'}</p>
              <p className={`text-xl mt-2 ${(topThree[1].return_percentage || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {(topThree[1].return_percentage || 0) >= 0 ? '+' : ''}{(topThree[1].return_percentage || 0).toFixed(2)}%
              </p>
            </>
          ) : (
            <p className="text-white/40">No data</p>
          )}
        </div>

        {/* First Place */}
        <div className="rounded-2xl border border-cyan-500/30 bg-[#0d0d14] ring-1 ring-cyan-500/10 p-6 text-center relative overflow-hidden">
          <p className="text-xs font-bold text-cyan-400/80 uppercase tracking-widest mb-2">#1 Gold</p>
          {loading ? (
            <p className="text-white/40">Loading...</p>
          ) : topThree[0] ? (
            <>
              {renderUser(topThree[0], 'text-xl')}
              <p className="text-xs text-white/50 mt-1">{topThree[0].etf_name || 'Unknown Fund'}</p>
              <p className={`text-2xl mt-2 ${(topThree[0].return_percentage || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {(topThree[0].return_percentage || 0) >= 0 ? '+' : ''}{(topThree[0].return_percentage || 0).toFixed(2)}%
              </p>
            </>
          ) : (
            <p className="text-white/40">No data</p>
          )}
        </div>

        {/* Third Place */}
        <div className="rounded-2xl border border-white/[0.07] bg-[#0d0d14] p-6 text-center">
          <p className="text-xs font-bold text-white/40 uppercase tracking-widest mb-2">#3 Bronze</p>
          {loading ? (
            <p className="text-white/40">Loading...</p>
          ) : topThree[2] ? (
            <>
              {renderUser(topThree[2], 'text-lg')}
              <p className="text-xs text-white/50 mt-1">{topThree[2].etf_name || 'Unknown Fund'}</p>
              <p className={`text-xl mt-2 ${(topThree[2].return_percentage || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {(topThree[2].return_percentage || 0) >= 0 ? '+' : ''}{(topThree[2].return_percentage || 0).toFixed(2)}%
              </p>
            </>
          ) : (
            <p className="text-white/40">No data</p>
          )}
        </div>
      </div>

      {/* Leaderboard Table */}
      <div className="rounded-2xl border border-white/[0.06] bg-[#0d0d14] overflow-hidden">
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-white/5 bg-white/2">
          <div className="col-span-1 text-xs text-white/40 uppercase tracking-widest">Rank</div>
          <div className="col-span-4 text-xs text-white/40 uppercase tracking-widest">Creator</div>
          <div className="col-span-4 text-xs text-white/40 uppercase tracking-widest">Fund Name</div>
          <div className="col-span-3 text-xs text-white/40 uppercase tracking-widest text-right">Return</div>
        </div>

        {/* Table Body */}
        {loading ? (
          <div className="py-24 text-center">
            <p className="text-white/40 text-lg">Loading...</p>
          </div>
        ) : leaderboard.length === 0 ? (
          <div className="py-24 text-center">
            <p className="text-white/40">No leaderboard data available yet</p>
            <p className="text-white/30 text-sm mt-2">Create and list a Tokenized Fund to appear here</p>
          </div>
        ) : (
          <div>
            {leaderboard.map((entry, index) => {
              const rank = entry.rank || index + 1;
              const borderColorClass = rank === 1 ? 'border-l-4 border-l-yellow-500' : rank === 2 ? 'border-l-4 border-l-gray-400' : rank === 3 ? 'border-l-4 border-l-amber-600' : '';
              return (
              <div
                key={`${entry.user_id || index}-${entry.etf_id || index}`}
                onClick={() => entry.etf_id && handleETFClick(entry.etf_id)}
                className={`grid grid-cols-12 gap-4 px-6 py-4 border-b border-white/5 hover:bg-white/5 transition-all cursor-pointer ${borderColorClass}`}
              >
                <div className="col-span-1 flex items-center">
                  <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-sm text-white">
                    {entry.rank || index + 1}
                  </div>
                </div>
                <div className="col-span-4 flex items-center">
                  {renderUserRow(entry)}
                </div>
                <div className="col-span-4 flex items-center">
                  <p className="text-white/80 hover:text-white transition-colors text-sm">{entry.etf_name || 'Unknown Fund'}</p>
                </div>
                <div className="col-span-3 flex items-center justify-end">
                  <p className={`text-lg font-mono text-white ${(entry.return_percentage || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {(entry.return_percentage || 0) >= 0 ? '+' : ''}{(entry.return_percentage || 0).toFixed(2)}%
                  </p>
                </div>
              </div>
            );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
