import { 
  LineChart, 
  Line, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend
} from 'recharts'
import { Thermometer, Wind, Sun, Compass } from 'lucide-react'

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export default function WeatherCharts({ data }) {
  // Prepare chart data
  const chartData = months.map((month, index) => ({
    month,
    temperature: data.monthly_temperatures[index] || 0,
    wind: data.monthly_wind_speeds[index] || 0,
    solar: data.monthly_solar_radiation[index] || 0
  }))

  const stats = [
    {
      icon: Thermometer,
      label: 'Avg Temperature',
      value: `${data.annual_avg_temp}C`,
      color: 'text-red-500',
      bg: 'bg-red-100'
    },
    {
      icon: Sun,
      label: 'Avg Solar Radiation',
      value: `${data.annual_avg_solar} MJ/m2`,
      color: 'text-amber-500',
      bg: 'bg-amber-100'
    },
    {
      icon: Compass,
      label: 'Dominant Wind',
      value: data.dominant_wind_direction,
      color: 'text-sky-500',
      bg: 'bg-sky-100'
    }
  ]

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-4 rounded-lg shadow-lg border border-slate-200">
          <p className="font-semibold text-slate-800">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: {entry.value.toFixed(1)} {entry.name === 'Temperature' ? 'C' : entry.name === 'Wind' ? 'km/h' : 'MJ/m2'}
            </p>
          ))}
        </div>
      )
    }
    return null
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div 
              key={stat.label}
              className="p-4 bg-white rounded-xl border border-slate-200"
            >
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg ${stat.bg} flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-xs text-slate-500">{stat.label}</p>
                  <p className="text-lg font-bold text-slate-800">{stat.value}</p>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Temperature Chart */}
      <div className="p-6 bg-white rounded-xl border border-slate-200">
        <div className="flex items-center gap-2 mb-4">
          <Thermometer className="w-5 h-5 text-red-500" />
          <h3 className="text-lg font-semibold text-slate-800">Monthly Temperature</h3>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="tempGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={12} unit="C" />
              <Tooltip content={<CustomTooltip />} />
              <Area 
                type="monotone" 
                dataKey="temperature" 
                name="Temperature"
                stroke="#ef4444" 
                strokeWidth={2}
                fill="url(#tempGradient)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Wind & Solar Chart */}
      <div className="p-6 bg-white rounded-xl border border-slate-200">
        <div className="flex items-center gap-2 mb-4">
          <Wind className="w-5 h-5 text-sky-500" />
          <h3 className="text-lg font-semibold text-slate-800">Wind Speed & Solar Radiation</h3>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
              <YAxis yAxisId="left" stroke="#0ea5e9" fontSize={12} />
              <YAxis yAxisId="right" orientation="right" stroke="#f59e0b" fontSize={12} />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Line 
                yAxisId="left"
                type="monotone" 
                dataKey="wind" 
                name="Wind"
                stroke="#0ea5e9" 
                strokeWidth={2}
                dot={{ fill: '#0ea5e9', strokeWidth: 2 }}
                activeDot={{ r: 6 }}
              />
              <Line 
                yAxisId="right"
                type="monotone" 
                dataKey="solar" 
                name="Solar"
                stroke="#f59e0b" 
                strokeWidth={2}
                dot={{ fill: '#f59e0b', strokeWidth: 2 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
