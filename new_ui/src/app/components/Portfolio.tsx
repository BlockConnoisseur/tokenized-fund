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
import { Info, MoreHorizontal } from 'lucide-react';

const healthData = [
  { month: 'Jan', value: 58 },
  { month: 'Feb', value: 78 },
  { month: 'Mar', value: 35 },
  { month: 'Apr', value: 72 },
  { month: 'May', value: 60 },
  { month: 'Jun', value: 42 },
];

const curveData = [
  { month: 'Jan', 'OG BOMB': 35, 'Shadowfolio': 45, 'BULLSIGHT 2026': 28 },
  { month: 'Feb', 'OG BOMB': 30, 'Shadowfolio': 40, 'BULLSIGHT 2026': 32 },
  { month: 'Mar', 'OG BOMB': 25, 'Shadowfolio': 30, 'BULLSIGHT 2026': 35 },
  { month: 'Apr', 'OG BOMB': 30, 'Shadowfolio': 35, 'BULLSIGHT 2026': 42 },
  { month: 'May', 'OG BOMB': 50, 'Shadowfolio': 45, 'BULLSIGHT 2026': 55 },
  { month: 'Jun', 'OG BOMB': 80, 'Shadowfolio': 60, 'BULLSIGHT 2026': 72 },
];

export function Portfolio() {
  const stats = [
    { label: 'Total Portfolio Value', value: '2,450', change: '+120', note: 'vs last month' },
    { label: 'Total Invested', value: '$154,900', change: '+8%', note: 'vs last month' },
    { label: 'Total Profit', value: '3,255', change: '+6%', note: 'vs last month' },
    { label: 'Holdings', value: '87%', change: '+5%', note: 'vs last month' },
  ];

  const holdings = [
    { name: 'test', creator: 'test', status: 'Active', performance: '+127.5%', room: '205', treatments: '3' },
    { name: 'test', creator: 'test', status: 'Active', performance: '+89.3%', room: '112', treatments: '2' },
    { name: 'test', creator: 'test', status: 'Active', performance: '+76.8%', room: '308', treatments: '4' },
  ];

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold mb-1">Portfolio</h1>
          <p className="text-sm text-white/60">Your MTF investments and holdings</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-2 gap-6 mb-6">
        {/* Bar Chart */}
        <div className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium">Portfolio Health Report</h2>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%" minHeight={256}>
              <BarChart data={healthData} barGap={8}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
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
                  cursor={{ fill: 'transparent', stroke: '#ffffff', strokeWidth: 2, strokeDasharray: '5 5' }}
                />
                <Bar 
                  dataKey="value" 
                  fill="#60a5fa" 
                  radius={[8, 8, 0, 0]} 
                  maxBarSize={50}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Line Chart */}
        <div className="bg-[#1a1a1a] rounded-xl border border-white/5 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium">Performance Trends</h2>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%" minHeight={256}>
              <LineChart data={curveData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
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
                <Line type="monotone" dataKey="OG BOMB" stroke="#60a5fa" strokeWidth={3} dot={{ fill: '#60a5fa', r: 4 }} />
                <Line type="monotone" dataKey="Shadowfolio" stroke="#fb923c" strokeWidth={3} dot={{ fill: '#fb923c', r: 4 }} />
                <Line type="monotone" dataKey="BULLSIGHT 2026" stroke="#ec4899" strokeWidth={3} dot={{ fill: '#ec4899', r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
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

      {/* Holdings Table */}
      <div className="bg-[#1a1a1a] rounded-xl border border-white/5 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/5">
          <h2 className="text-lg font-medium">Your Holdings</h2>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/5">
                <th className="px-6 py-3 text-left">
                  <input type="checkbox" className="w-4 h-4 rounded bg-black/20 border border-white/10" />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                  MTF Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                  Creator
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                  Performance
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                  Room No.
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                  Treatments
                </th>
                <th className="px-6 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {holdings.map((holding, index) => (
                <tr key={index} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                  <td className="px-6 py-4">
                    <input type="checkbox" className="w-4 h-4 rounded bg-black/20 border border-white/10" />
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-medium">{holding.name}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-white/60">{holding.creator}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
                      <span className="text-sm text-white/60">{holding.status}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-emerald-400">{holding.performance}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-white/60">{holding.room}</td>
                  <td className="px-6 py-4 text-sm text-white/60">{holding.treatments}</td>
                  <td className="px-6 py-4">
                    <button className="p-1 rounded hover:bg-white/5 transition-colors">
                      <MoreHorizontal className="w-4 h-4 text-white/40" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}