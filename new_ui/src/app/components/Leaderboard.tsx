import { Trophy, Info } from 'lucide-react';

export function Leaderboard() {
  const leaders = [
    {
      rank: 1,
      creator: 'test',
      etfName: 'test',
      performance: '+127.5%',
      volume: '$1.25M',
      investors: 342,
    },
    {
      rank: 2,
      creator: 'test',
      etfName: 'test',
      performance: '+89.3%',
      volume: '$980K',
      investors: 287,
    },
    {
      rank: 3,
      creator: 'test',
      etfName: 'test',
      performance: '+76.8%',
      volume: '$750K',
      investors: 198,
    },
    {
      rank: 4,
      creator: 'test',
      etfName: 'test',
      performance: '+54.2%',
      volume: '$620K',
      investors: 156,
    },
    {
      rank: 5,
      creator: 'test',
      etfName: 'test',
      performance: '+43.1%',
      volume: '$480K',
      investors: 124,
    },
  ];

  const stats = [
    { label: 'Total ETFs', value: '247', change: '+12%', note: 'vs last month' },
    { label: 'Total Volume', value: '$4.08M', change: '+18%', note: 'vs last month' },
    { label: 'Active Traders', value: '1,107', change: '+8%', note: 'vs last month' },
    { label: 'Avg. Performance', value: '+42.3%', change: '+5.2%', note: 'vs last month' },
  ];

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold mb-1">Leaderboard</h1>
          <p className="text-sm text-white/60">Top performing MTF creators on the platform</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-4 gap-6 mb-6">
        {stats.map((stat, index) => (
          <div key={index} className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6">
            <div className="flex items-start justify-between mb-2">
              <p className="text-sm text-white/40">{stat.label}</p>
              <button className="text-white/40 hover:text-white/60">
                <Info className="w-4 h-4" />
              </button>
            </div>
            <p className="text-2xl font-semibold mb-1">{stat.value}</p>
            <p className="text-sm text-emerald-400">{stat.change}</p>
            <p className="text-xs text-white/30 mt-1">{stat.note}</p>
          </div>
        ))}
      </div>

      {/* Leaderboard Table */}
      <div className="bg-[#1a1a1a] rounded-xl border border-white/5 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/5">
          <h2 className="text-lg font-medium">Top Creators</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/5">
                <th className="px-6 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                  Rank
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                  Creator
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                  MTF Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                  Performance
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                  Volume
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                  Investors
                </th>
              </tr>
            </thead>
            <tbody>
              {leaders.map((leader, index) => (
                <tr key={index} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                  <td className="px-6 py-4">
                    {leader.rank <= 3 ? (
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                          leader.rank === 1
                            ? 'bg-yellow-500/20 text-yellow-400'
                            : leader.rank === 2
                            ? 'bg-gray-400/20 text-gray-400'
                            : 'bg-orange-500/20 text-orange-400'
                        }`}
                      >
                        {leader.rank}
                      </div>
                    ) : (
                      <span className="text-sm text-white/60 pl-3">{leader.rank}</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-medium">{leader.creator}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-white/80">{leader.etfName}</td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-emerald-400">{leader.performance}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-white/60">{leader.volume}</td>
                  <td className="px-6 py-4 text-sm text-white/60">{leader.investors}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}