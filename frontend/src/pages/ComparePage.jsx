import { useState } from 'react'
import { MapPin, Search, Loader2, ArrowRight, X, Scale, Sun, Wind, Thermometer } from 'lucide-react'
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from 'recharts'
import { fetchGeocode, fetchWeather } from '../utils/api'

export default function ComparePage() {
  const [locations, setLocations] = useState([
    { id: 1, name: '', data: null, loading: false, error: null },
    { id: 2, name: '', data: null, loading: false, error: null }
  ])

  const handleLocationChange = (id, value) => {
    setLocations(prev => prev.map(loc => 
      loc.id === id ? { ...loc, name: value, error: null } : loc
    ))
  }

  const fetchLocationData = async (id) => {
    const location = locations.find(l => l.id === id)
    if (!location?.name) return

    setLocations(prev => prev.map(loc => 
      loc.id === id ? { ...loc, loading: true, error: null } : loc
    ))

    try {
      const geo = await fetchGeocode(location.name)
      const weather = await fetchWeather(geo.lat, geo.lon)
      
      setLocations(prev => prev.map(loc => 
        loc.id === id ? { 
          ...loc, 
          loading: false, 
          data: { geo, weather },
          error: null 
        } : loc
      ))
    } catch (error) {
      setLocations(prev => prev.map(loc => 
        loc.id === id ? { 
          ...loc, 
          loading: false, 
          error: error.message || 'Failed to fetch data'
        } : loc
      ))
    }
  }

  const clearLocation = (id) => {
    setLocations(prev => prev.map(loc => 
      loc.id === id ? { ...loc, name: '', data: null, error: null } : loc
    ))
  }

  const bothLoaded = locations.every(l => l.data)

  // Prepare comparison data
  const comparisonData = bothLoaded ? {
    temperature: locations[0].data.weather.monthly_temperatures.map((temp, idx) => ({
      month: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][idx],
      [locations[0].name]: temp,
      [locations[1].name]: locations[1].data.weather.monthly_temperatures[idx]
    })),
    radar: [
      { 
        metric: 'Avg Temp',
        [locations[0].name]: normalizeValue(locations[0].data.weather.annual_avg_temp, 0, 40),
        [locations[1].name]: normalizeValue(locations[1].data.weather.annual_avg_temp, 0, 40)
      },
      { 
        metric: 'Solar',
        [locations[0].name]: normalizeValue(locations[0].data.weather.annual_avg_solar, 0, 30),
        [locations[1].name]: normalizeValue(locations[1].data.weather.annual_avg_solar, 0, 30)
      },
      { 
        metric: 'Max Wind',
        [locations[0].name]: normalizeValue(Math.max(...locations[0].data.weather.monthly_wind_speeds), 0, 50),
        [locations[1].name]: normalizeValue(Math.max(...locations[1].data.weather.monthly_wind_speeds), 0, 50)
      },
      { 
        metric: 'Temp Range',
        [locations[0].name]: normalizeValue(
          Math.max(...locations[0].data.weather.monthly_temperatures) - Math.min(...locations[0].data.weather.monthly_temperatures),
          0, 30
        ),
        [locations[1].name]: normalizeValue(
          Math.max(...locations[1].data.weather.monthly_temperatures) - Math.min(...locations[1].data.weather.monthly_temperatures),
          0, 30
        )
      },
      { 
        metric: 'Summer Solar',
        [locations[0].name]: normalizeValue(
          (locations[0].data.weather.monthly_solar_radiation[5] + locations[0].data.weather.monthly_solar_radiation[6] + locations[0].data.weather.monthly_solar_radiation[7]) / 3,
          0, 30
        ),
        [locations[1].name]: normalizeValue(
          (locations[1].data.weather.monthly_solar_radiation[5] + locations[1].data.weather.monthly_solar_radiation[6] + locations[1].data.weather.monthly_solar_radiation[7]) / 3,
          0, 30
        )
      }
    ]
  } : null

  function normalizeValue(value, min, max) {
    return Math.round(((value - min) / (max - min)) * 100)
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center shadow-lg shadow-purple-500/30">
            <Scale className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-slate-800">Compare Locations</h1>
            <p className="text-slate-600">Analyze climate differences between two sites</p>
          </div>
        </div>
      </div>

      {/* Location Inputs */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        {locations.map((location, idx) => (
          <div 
            key={location.id}
            className={`p-6 bg-white rounded-xl border-2 transition-all ${
              location.data ? 'border-green-200 bg-green-50/30' : 'border-slate-200'
            }`}
          >
            <div className="flex items-center gap-2 mb-4">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${
                idx === 0 ? 'bg-blue-500' : 'bg-amber-500'
              }`}>
                {idx + 1}
              </div>
              <span className="font-medium text-slate-700">Location {idx + 1}</span>
            </div>

            <div className="relative">
              <input
                type="text"
                value={location.name}
                onChange={(e) => handleLocationChange(location.id, e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchLocationData(location.id)}
                placeholder="Enter city or address..."
                className="w-full px-4 py-3 pr-24 rounded-xl border border-slate-200 focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
                {location.data && (
                  <button
                    onClick={() => clearLocation(location.id)}
                    className="p-2 text-slate-400 hover:text-red-500"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => fetchLocationData(location.id)}
                  disabled={!location.name || location.loading}
                  className="p-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:bg-slate-300 transition-colors"
                >
                  {location.loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {location.error && (
              <p className="mt-2 text-sm text-red-500">{location.error}</p>
            )}

            {location.data && (
              <div className="mt-4 space-y-3 animate-fade-in">
                <div className="flex items-start gap-2 text-sm text-slate-600">
                  <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span className="line-clamp-2">{location.data.geo.display_name}</span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2 bg-white rounded-lg text-center">
                    <Thermometer className="w-4 h-4 mx-auto text-red-500" />
                    <p className="text-xs text-slate-500 mt-1">Avg Temp</p>
                    <p className="font-semibold text-slate-800">{location.data.weather.annual_avg_temp}C</p>
                  </div>
                  <div className="p-2 bg-white rounded-lg text-center">
                    <Sun className="w-4 h-4 mx-auto text-amber-500" />
                    <p className="text-xs text-slate-500 mt-1">Solar</p>
                    <p className="font-semibold text-slate-800">{location.data.weather.annual_avg_solar}</p>
                  </div>
                  <div className="p-2 bg-white rounded-lg text-center">
                    <Wind className="w-4 h-4 mx-auto text-sky-500" />
                    <p className="text-xs text-slate-500 mt-1">Wind</p>
                    <p className="font-semibold text-slate-800">{location.data.weather.dominant_wind_direction}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Comparison Charts */}
      {bothLoaded && comparisonData && (
        <div className="space-y-6 animate-fade-in">
          {/* Temperature Comparison */}
          <div className="p-6 bg-white rounded-xl border border-slate-200">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Monthly Temperature Comparison</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonData.temperature} barGap={2}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} unit="C" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px'
                    }}
                  />
                  <Legend />
                  <Bar dataKey={locations[0].name} fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey={locations[1].name} fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Radar Comparison */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="p-6 bg-white rounded-xl border border-slate-200">
              <h3 className="text-lg font-semibold text-slate-800 mb-4">Climate Profile Comparison</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={comparisonData.radar}>
                    <PolarGrid stroke="#e2e8f0" />
                    <PolarAngleAxis dataKey="metric" fontSize={11} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} fontSize={10} />
                    <Radar
                      name={locations[0].name}
                      dataKey={locations[0].name}
                      stroke="#3b82f6"
                      fill="#3b82f6"
                      fillOpacity={0.3}
                      strokeWidth={2}
                    />
                    <Radar
                      name={locations[1].name}
                      dataKey={locations[1].name}
                      stroke="#f59e0b"
                      fill="#f59e0b"
                      fillOpacity={0.3}
                      strokeWidth={2}
                    />
                    <Legend />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Key Differences */}
            <div className="p-6 bg-white rounded-xl border border-slate-200">
              <h3 className="text-lg font-semibold text-slate-800 mb-4">Key Differences</h3>
              
              <div className="space-y-4">
                <ComparisonRow
                  label="Annual Temperature"
                  value1={`${locations[0].data.weather.annual_avg_temp}C`}
                  value2={`${locations[1].data.weather.annual_avg_temp}C`}
                  diff={locations[0].data.weather.annual_avg_temp - locations[1].data.weather.annual_avg_temp}
                  unit="C"
                  color1="blue"
                  color2="amber"
                />
                
                <ComparisonRow
                  label="Solar Radiation"
                  value1={`${locations[0].data.weather.annual_avg_solar} MJ`}
                  value2={`${locations[1].data.weather.annual_avg_solar} MJ`}
                  diff={locations[0].data.weather.annual_avg_solar - locations[1].data.weather.annual_avg_solar}
                  unit=" MJ/m2"
                  color1="blue"
                  color2="amber"
                />

                <ComparisonRow
                  label="Summer Peak Temp"
                  value1={`${Math.max(...locations[0].data.weather.monthly_temperatures.slice(5, 8)).toFixed(1)}C`}
                  value2={`${Math.max(...locations[1].data.weather.monthly_temperatures.slice(5, 8)).toFixed(1)}C`}
                  diff={Math.max(...locations[0].data.weather.monthly_temperatures.slice(5, 8)) - Math.max(...locations[1].data.weather.monthly_temperatures.slice(5, 8))}
                  unit="C"
                  color1="blue"
                  color2="amber"
                />

                <ComparisonRow
                  label="Winter Low Temp"
                  value1={`${Math.min(...locations[0].data.weather.monthly_temperatures.slice(0, 3)).toFixed(1)}C`}
                  value2={`${Math.min(...locations[1].data.weather.monthly_temperatures.slice(0, 3)).toFixed(1)}C`}
                  diff={Math.min(...locations[0].data.weather.monthly_temperatures.slice(0, 3)) - Math.min(...locations[1].data.weather.monthly_temperatures.slice(0, 3))}
                  unit="C"
                  color1="blue"
                  color2="amber"
                />
              </div>

              {/* Design Implications */}
              <div className="mt-6 p-4 bg-green-50 rounded-lg border border-green-100">
                <h4 className="font-medium text-green-800 mb-2">Design Implications</h4>
                <ul className="text-sm text-green-700 space-y-1">
                  {getDesignImplications(locations[0].data.weather, locations[1].data.weather).map((impl, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <ArrowRight className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <span>{impl}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!bothLoaded && (
        <div className="p-12 bg-white rounded-xl border-2 border-dashed border-slate-200 text-center">
          <Scale className="w-12 h-12 mx-auto text-slate-300" />
          <h3 className="mt-4 text-lg font-semibold text-slate-600">Enter Two Locations to Compare</h3>
          <p className="mt-2 text-slate-500">
            Search for both locations above to see a detailed climate comparison.
          </p>
        </div>
      )}
    </div>
  )
}

function ComparisonRow({ label, value1, value2, diff, unit, color1, color2 }) {
  const absDiff = Math.abs(diff).toFixed(1)
  const winner = diff > 0 ? 1 : diff < 0 ? 2 : 0

  return (
    <div className="flex items-center gap-4">
      <span className="w-32 text-sm text-slate-600">{label}</span>
      <div className={`flex-1 text-center p-2 rounded-lg ${winner === 1 ? 'bg-blue-100 ring-2 ring-blue-300' : 'bg-slate-50'}`}>
        <span className={`font-semibold ${winner === 1 ? 'text-blue-700' : 'text-slate-700'}`}>{value1}</span>
      </div>
      <div className="w-20 text-center">
        {diff !== 0 && (
          <span className={`text-xs font-medium px-2 py-1 rounded-full ${
            diff > 0 ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'
          }`}>
            {diff > 0 ? '+' : ''}{absDiff}{unit}
          </span>
        )}
      </div>
      <div className={`flex-1 text-center p-2 rounded-lg ${winner === 2 ? 'bg-amber-100 ring-2 ring-amber-300' : 'bg-slate-50'}`}>
        <span className={`font-semibold ${winner === 2 ? 'text-amber-700' : 'text-slate-700'}`}>{value2}</span>
      </div>
    </div>
  )
}

function getDesignImplications(weather1, weather2) {
  const implications = []
  
  const tempDiff = weather1.annual_avg_temp - weather2.annual_avg_temp
  if (Math.abs(tempDiff) > 3) {
    implications.push(
      tempDiff > 0 
        ? 'Location 1 requires more cooling strategies and better shading'
        : 'Location 2 requires more cooling strategies and better shading'
    )
  }

  const solarDiff = weather1.annual_avg_solar - weather2.annual_avg_solar
  if (Math.abs(solarDiff) > 3) {
    implications.push(
      solarDiff > 0
        ? 'Location 1 has higher solar potential - prioritize shading and PV'
        : 'Location 2 has higher solar potential - prioritize shading and PV'
    )
  }

  if (weather1.dominant_wind_direction !== weather2.dominant_wind_direction) {
    implications.push(`Wind directions differ (${weather1.dominant_wind_direction} vs ${weather2.dominant_wind_direction}) - ventilation strategies will vary`)
  }

  if (implications.length === 0) {
    implications.push('Both locations have similar climate profiles - similar design strategies apply')
  }

  return implications
}
