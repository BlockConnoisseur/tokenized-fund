import { Plus, Download, Filter, ArrowUpDown, Info } from 'lucide-react';
import { motion } from 'motion/react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ComposedChart,
} from 'recharts';

interface DashboardProps {
  onNavigate: (tab: string) => void;
}

const performanceData = [
  { month: 'Jan', value: 58, target: 45 },
  { month: 'Feb', value: 78, target: 65 },
  { month: 'Mar', value: 35, target: 55 },
  { month: 'Apr', value: 72, target: 68 },
  { month: 'May', value: 60, target: 45 },
  { month: 'Jun', value: 42, target: 58 },
];

const engagementData = [
  { day: 'Oct 25', interactions: 68, marker: 52 },
  { day: 'Oct 26', interactions: 82, marker: 58 },
  { day: 'Oct 27', interactions: 45, marker: 42 },
  { day: 'Oct 28', interactions: 62, marker: 75 },
  { day: 'Oct 29', interactions: 52, marker: 48 },
  { day: 'Oct 30', interactions: 68, marker: 72 },
  { day: 'Oct 31', interactions: 58, marker: 55 },
];

export function Dashboard({ onNavigate }: DashboardProps) {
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
          <h1 className="text-2xl font-semibold mb-1">Dashboard</h1>
          <p className="text-sm text-white/60">Overview of your MTFs and platform activity</p>
        </div>
        <button
          onClick={() => onNavigate('list-new-etf')}
          className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-500 transition-all flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Create MTF
        </button>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-4 gap-6 mb-6">
        <motion.div
          className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <div className="flex items-start justify-between mb-2">
            <p className="text-sm text-white/40">Total Volume</p>
            <button className="text-white/40 hover:text-white/60">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <p className="text-2xl font-semibold mb-1">$2,438,920</p>
          <p className="text-sm text-emerald-400">+7.56%</p>
          <p className="text-xs text-white/30 mt-1">vs last month</p>
        </motion.div>

        <motion.div
          className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          <div className="flex items-start justify-between mb-2">
            <p className="text-sm text-white/40">Active MTFs</p>
            <button className="text-white/40 hover:text-white/60">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <p className="text-2xl font-semibold mb-1">247</p>
          <p className="text-sm text-emerald-400">+12%</p>
          <p className="text-xs text-white/30 mt-1">vs last month</p>
        </motion.div>

        <motion.div
          className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
        >
          <div className="flex items-start justify-between mb-2">
            <p className="text-sm text-white/40">Total Investors</p>
            <button className="text-white/40 hover:text-white/60">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <p className="text-2xl font-semibold mb-1">1,107</p>
          <p className="text-sm text-emerald-400">+8%</p>
          <p className="text-xs text-white/30 mt-1">vs last month</p>
        </motion.div>

        <motion.div
          className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
        >
          <div className="flex items-start justify-between mb-2">
            <p className="text-sm text-white/40">Avg Performance</p>
            <button className="text-white/40 hover:text-white/60">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <p className="text-2xl font-semibold mb-1">+42.3%</p>
          <p className="text-sm text-emerald-400">+5.2%</p>
          <p className="text-xs text-white/30 mt-1">vs last month</p>
        </motion.div>
      </div>

      {/* Bottom Sections */}
      <div className="grid grid-cols-2 gap-6 mb-6">
        {/* Platform Volume Overview */}
        <motion.div
          className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-medium">Platform Volume</h2>
            <button className="text-white/40 hover:text-white/60">
              <Info className="w-4 h-4" />
            </button>
          </div>

          <div className="mb-6">
            <p className="text-sm text-white/40 mb-1">Total Trading Volume</p>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-semibold">$2,438,920</p>
              <span className="text-sm text-emerald-400">+7.56%</span>
            </div>
          </div>

          <div className="h-64 mb-6">
            <ResponsiveContainer width="100%" height="100%" minHeight={256}>
              <ComposedChart data={performanceData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.03)"
                  vertical={false}
                />
                <XAxis
                  dataKey="month"
                  stroke="rgba(255,255,255,0.2)"
                  tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.05)' }}
                />
                <YAxis
                  stroke="rgba(255,255,255,0.2)"
                  tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.05)' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#18181b',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: '#fff' }}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="#fb923c"
                  strokeWidth={2}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                <p className="text-xs text-blue-400">Buy Volume</p>
              </div>
              <p className="text-lg font-semibold">$1.4M</p>
              <p className="text-xs text-white/40">57% of total</p>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                <p className="text-xs text-emerald-400">Sell Volume</p>
              </div>
              <p className="text-lg font-semibold">$1.0M</p>
              <p className="text-xs text-white/40">43% of total</p>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
                <p className="text-xs text-yellow-400">Unique Traders</p>
              </div>
              <p className="text-lg font-semibold">1,107</p>
              <p className="text-xs text-white/40">+8% this month</p>
            </div>
          </div>
        </motion.div>

        {/* Trading Activity */}
        <motion.div
          className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-medium">Trading Activity</h2>
            <button className="text-white/40 hover:text-white/60">
              <Info className="w-4 h-4" />
            </button>
          </div>

          <div className="mb-6">
            <p className="text-sm text-white/40 mb-1">Total Transactions</p>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-semibold">1,284,675</p>
              <span className="text-sm text-emerald-400">+5.92%</span>
            </div>
          </div>

          <div className="h-64 mb-6">
            <ResponsiveContainer width="100%" height="100%" minHeight={256}>
              <ComposedChart data={engagementData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.03)"
                  vertical={false}
                />
                <XAxis
                  dataKey="day"
                  stroke="rgba(255,255,255,0.2)"
                  tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.05)' }}
                />
                <YAxis
                  stroke="rgba(255,255,255,0.2)"
                  tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.05)' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#18181b',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: '#fff' }}
                />
                <Bar
                  dataKey="interactions"
                  fill="#fb923c"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={40}
                />
                <Line
                  type="monotone"
                  dataKey="marker"
                  stroke="#fb923c"
                  strokeWidth={2}
                  dot={{ fill: '#fb923c', r: 4 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-px h-3 bg-blue-500"></div>
                <p className="text-xs text-blue-400">Avg Transaction</p>
              </div>
              <p className="text-lg font-semibold">$2.2K</p>
              <p className="text-xs text-white/40">per trade</p>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-px h-3 bg-emerald-500"></div>
                <p className="text-xs text-emerald-400">Daily Trades</p>
              </div>
              <p className="text-lg font-semibold">184</p>
              <p className="text-xs text-white/40">24h average</p>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-px h-3 bg-yellow-500"></div>
                <p className="text-xs text-yellow-400">Success Rate</p>
              </div>
              <p className="text-lg font-semibold">98.1%</p>
              <p className="text-xs text-white/40">transactions</p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}