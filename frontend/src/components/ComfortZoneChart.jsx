import { useMemo } from 'react'
import { 
  ScatterChart, 
  Scatter, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  ReferenceArea,
  ReferenceLine
} from 'recharts'
import { ThermometerSun } from 'lucide-react'

// Comfort zone boundaries (simplified ASHRAE 55)
const COMFORT_ZONE = {
  tempMin: 18,
  tempMax: 26,
  humidityMin: 30,
  humidityMax: 60
}

// Extended comfort with passive strategies
const EXTENDED_ZONES = {
  naturalVentilation: { tempMax: 30 },
  thermalMass: { tempMin: 15 },
  evaporativeCooling: { tempMax: 32, humidityMax: 40 }
}

export default function ComfortZoneChart({ weatherData }) {
  // Generate monthly comfort data points
  const comfortData = useMemo(() => {
    if (!weatherData) return []

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    
    return weatherData.monthly_temperatures.map((temp, idx) => {
      // Estimate humidity based on temperature and solar radiation
      // Higher temps in coastal areas = higher humidity, desert = lower
      const solar = weatherData.monthly_solar_radiation[idx] || 15
      const baseHumidity = 50
      const humidityVariation = (20 - temp) * 1.5 + (solar - 15) * -0.5
      const humidity = Math.max(20, Math.min(80, baseHumidity + humidityVariation + (Math.random() * 10 - 5)))

      const inComfortZone = 
        temp >= COMFORT_ZONE.tempMin && 
        temp <= COMFORT_ZONE.tempMax && 
        humidity >= COMFORT_ZONE.humidityMin && 
        humidity <= COMFORT_ZONE.humidityMax

      const canUseNaturalVent = temp <= EXTENDED_ZONES.naturalVentilation.tempMax && temp > COMFORT_ZONE.tempMax
      const canUseThermalMass = temp >= EXTENDED_ZONES.thermalMass.tempMin && temp < COMFORT_ZONE.tempMin
      const canUseEvapCooling = temp <= EXTENDED_ZONES.evaporativeCooling.tempMax && humidity <= EXTENDED_ZONES.evaporativeCooling.humidityMax

      return {
        month: months[idx],
        temperature: Math.round(temp * 10) / 10,
        humidity: Math.round(humidity),
        inComfortZone,
        strategy: inComfortZone ? 'comfort' : 
                  canUseNaturalVent ? 'ventilation' :
                  canUseThermalMass ? 'thermal-mass' :
                  canUseEvapCooling ? 'evaporative' : 'mechanical'
      }
    })
  }, [weatherData])

  // Calculate comfort statistics
  const stats = useMemo(() => {
    if (!comfortData.length) return null

    const comfortMonths = comfortData.filter(d => d.inComfortZone).length
    const ventMonths = comfortData.filter(d => d.strategy === 'ventilation').length
    const thermalMonths = comfortData.filter(d => d.strategy === 'thermal-mass').length
    const mechMonths = comfortData.filter(d => d.strategy === 'mechanical').length

    return {
      comfortMonths,
      ventMonths,
      thermalMonths,
      mechMonths,
      passivePercent: Math.round(((comfortMonths + ventMonths + thermalMonths) / 12) * 100)
    }
  }, [comfortData])

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="bg-white p-3 rounded-lg shadow-lg border border-slate-200">
          <p className="font-semibold text-slate-800">{data.month}</p>
          <p className="text-sm text-slate-600">Temperature: {data.temperature}C</p>
          <p className="text-sm text-slate-600">Humidity: {data.humidity}%</p>
          <p className={`text-sm font-medium mt-1 ${
            data.inComfortZone ? 'text-green-600' : 
            data.strategy === 'mechanical' ? 'text-red-600' : 'text-amber-600'
          }`}>
            {data.inComfortZone ? 'Within Comfort Zone' :
             data.strategy === 'ventilation' ? 'Natural Ventilation Needed' :
             data.strategy === 'thermal-mass' ? 'Thermal Mass Strategy' :
             data.strategy === 'evaporative' ? 'Evaporative Cooling' : 'Mechanical HVAC Required'}
          </p>
        </div>
      )
    }
    return null
  }

  const getPointColor = (strategy) => {
    switch (strategy) {
      case 'comfort': return '#22c55e'
      case 'ventilation': return '#3b82f6'
      case 'thermal-mass': return '#8b5cf6'
      case 'evaporative': return '#06b6d4'
      default: return '#ef4444'
    }
  }

  return (
    <div className="p-6 bg-white rounded-xl border border-slate-200 animate-fade-in">
      <div className="flex items-center gap-2 mb-4">
        <ThermometerSun className="w-5 h-5 text-amber-500" />
        <h3 className="text-lg font-semibold text-slate-800">Thermal Comfort Analysis</h3>
      </div>

      {/* Stats Summary */}
      {stats && (
        <div className="grid grid-cols-4 gap-3 mb-6">
          <div className="p-3 bg-green-50 rounded-lg text-center">
            <p className="text-2xl font-bold text-green-600">{stats.comfortMonths}</p>
            <p className="text-xs text-green-700">Comfort Months</p>
          </div>
          <div className="p-3 bg-blue-50 rounded-lg text-center">
            <p className="text-2xl font-bold text-blue-600">{stats.ventMonths}</p>
            <p className="text-xs text-blue-700">Ventilation</p>
          </div>
          <div className="p-3 bg-purple-50 rounded-lg text-center">
            <p className="text-2xl font-bold text-purple-600">{stats.thermalMonths}</p>
            <p className="text-xs text-purple-700">Thermal Mass</p>
          </div>
          <div className="p-3 bg-red-50 rounded-lg text-center">
            <p className="text-2xl font-bold text-red-600">{stats.mechMonths}</p>
            <p className="text-xs text-red-700">HVAC Needed</p>
          </div>
        </div>
      )}

      {/* Passive Potential Bar */}
      {stats && (
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-slate-700">Passive Design Potential</span>
            <span className="text-sm font-bold text-green-600">{stats.passivePercent}%</span>
          </div>
          <div className="h-3 bg-slate-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-green-400 to-green-600 rounded-full transition-all duration-1000"
              style={{ width: `${stats.passivePercent}%` }}
            />
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {stats.passivePercent}% of the year can be comfortable with passive strategies alone
          </p>
        </div>
      )}

      {/* Psychrometric Chart */}
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            
            {/* Comfort Zone */}
            <ReferenceArea
              x1={COMFORT_ZONE.tempMin}
              x2={COMFORT_ZONE.tempMax}
              y1={COMFORT_ZONE.humidityMin}
              y2={COMFORT_ZONE.humidityMax}
              fill="#22c55e"
              fillOpacity={0.15}
              stroke="#22c55e"
              strokeDasharray="4 4"
            />

            {/* Extended zones */}
            <ReferenceArea
              x1={COMFORT_ZONE.tempMax}
              x2={EXTENDED_ZONES.naturalVentilation.tempMax}
              y1={COMFORT_ZONE.humidityMin}
              y2={COMFORT_ZONE.humidityMax}
              fill="#3b82f6"
              fillOpacity={0.1}
            />

            <XAxis 
              dataKey="temperature" 
              type="number" 
              domain={[5, 40]}
              name="Temperature"
              unit="C"
              stroke="#94a3b8"
              fontSize={12}
              label={{ value: 'Temperature (C)', position: 'bottom', offset: 0, fill: '#64748b', fontSize: 11 }}
            />
            <YAxis 
              dataKey="humidity" 
              type="number" 
              domain={[10, 90]}
              name="Humidity"
              unit="%"
              stroke="#94a3b8"
              fontSize={12}
              label={{ value: 'Relative Humidity (%)', angle: -90, position: 'left', offset: 10, fill: '#64748b', fontSize: 11 }}
            />

            <ReferenceLine x={COMFORT_ZONE.tempMin} stroke="#22c55e" strokeDasharray="3 3" />
            <ReferenceLine x={COMFORT_ZONE.tempMax} stroke="#22c55e" strokeDasharray="3 3" />

            <Tooltip content={<CustomTooltip />} />

            {/* Plot monthly data points */}
            {comfortData.map((point, idx) => (
              <Scatter
                key={point.month}
                name={point.month}
                data={[point]}
                fill={getPointColor(point.strategy)}
              >
              </Scatter>
            ))}

            <Scatter
              name="Monthly Climate"
              data={comfortData}
              fill="#64748b"
              shape={(props) => {
                const { cx, cy, payload } = props
                const color = getPointColor(payload.strategy)
                return (
                  <g>
                    <circle cx={cx} cy={cy} r={8} fill={color} opacity={0.8} />
                    <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" fontSize={8} fill="white" fontWeight="bold">
                      {payload.month.slice(0, 1)}
                    </text>
                  </g>
                )
              }}
            />
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t border-slate-100">
        {[
          { color: '#22c55e', label: 'Comfort Zone' },
          { color: '#3b82f6', label: 'Natural Ventilation' },
          { color: '#8b5cf6', label: 'Thermal Mass' },
          { color: '#06b6d4', label: 'Evaporative Cooling' },
          { color: '#ef4444', label: 'Mechanical HVAC' }
        ].map(item => (
          <div key={item.label} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
            <span className="text-xs text-slate-600">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
