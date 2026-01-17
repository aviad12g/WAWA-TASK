import { useMemo, useRef, useEffect } from 'react'
import { Sun, Calendar, Clock, ArrowDown } from 'lucide-react'

const SEASONS = [
  { name: 'Winter Solstice', color: '#3b82f6', day: 355 },
  { name: 'Spring Equinox', color: '#22c55e', day: 80 },
  { name: 'Summer Solstice', color: '#f59e0b', day: 172 },
  { name: 'Fall Equinox', color: '#ef4444', day: 266 }
]

export default function SolarPathVisualization({ sunPaths, latitude, shading }) {
  const canvasRef = useRef(null)

  // Draw sun path diagram
  useEffect(() => {
    if (!canvasRef.current || !sunPaths) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const width = canvas.width
    const height = canvas.height
    const centerX = width / 2
    const centerY = height - 40
    const radius = Math.min(width, height) - 80

    // Clear canvas
    ctx.clearRect(0, 0, width, height)

    // Draw background
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(0, 0, width, height)

    // Draw horizon line
    ctx.beginPath()
    ctx.moveTo(20, centerY)
    ctx.lineTo(width - 20, centerY)
    ctx.strokeStyle = '#94a3b8'
    ctx.lineWidth = 2
    ctx.stroke()

    // Draw altitude circles (10, 30, 50, 70, 90 degrees)
    ctx.strokeStyle = '#e2e8f0'
    ctx.lineWidth = 1
    ctx.setLineDash([5, 5])
    
    for (let alt = 10; alt <= 90; alt += 20) {
      const r = (radius / 2) * (1 - alt / 90)
      ctx.beginPath()
      ctx.arc(centerX, centerY, r, Math.PI, 0)
      ctx.stroke()
      
      // Label
      ctx.fillStyle = '#94a3b8'
      ctx.font = '10px system-ui'
      ctx.textAlign = 'left'
      ctx.fillText(`${alt}`, centerX + r + 5, centerY - 5)
    }
    ctx.setLineDash([])

    // Draw azimuth lines
    ctx.strokeStyle = '#e2e8f0'
    ctx.lineWidth = 1
    
    const azimuths = [
      { angle: 0, label: 'N' },
      { angle: 45, label: 'NE' },
      { angle: 90, label: 'E' },
      { angle: 135, label: 'SE' },
      { angle: 180, label: 'S' },
      { angle: 225, label: 'SW' },
      { angle: 270, label: 'W' },
      { angle: 315, label: 'NW' }
    ]

    azimuths.forEach(({ angle, label }) => {
      const rad = (angle - 90) * (Math.PI / 180)
      const x = centerX + Math.cos(rad) * (radius / 2 + 10)
      const y = centerY + Math.sin(rad) * (radius / 2 + 10)
      
      if (y <= centerY) {
        ctx.beginPath()
        ctx.moveTo(centerX, centerY)
        ctx.lineTo(x, y)
        ctx.stroke()
        
        // Label
        ctx.fillStyle = '#64748b'
        ctx.font = 'bold 12px system-ui'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        const labelX = centerX + Math.cos(rad) * (radius / 2 + 25)
        const labelY = centerY + Math.sin(rad) * (radius / 2 + 25)
        if (labelY <= centerY + 5) {
          ctx.fillText(label, labelX, labelY)
        }
      }
    })

    // Draw sun paths for each season
    SEASONS.forEach(({ name, color }) => {
      const positions = sunPaths[name] || []
      if (positions.length < 2) return

      ctx.beginPath()
      ctx.strokeStyle = color
      ctx.lineWidth = 3

      positions.forEach((pos, idx) => {
        const { altitude, azimuth } = pos
        
        // Convert to canvas coordinates
        // Altitude 0 = edge, 90 = center
        const r = (radius / 2) * (1 - altitude / 90)
        const rad = (azimuth - 90) * (Math.PI / 180)
        const x = centerX + Math.cos(rad) * r
        const y = centerY + Math.sin(rad) * r

        if (idx === 0) {
          ctx.moveTo(x, y)
        } else {
          ctx.lineTo(x, y)
        }
      })
      ctx.stroke()

      // Draw sun positions for key hours
      positions.forEach((pos) => {
        if (pos.hour % 2 === 0) {
          const r = (radius / 2) * (1 - pos.altitude / 90)
          const rad = (pos.azimuth - 90) * (Math.PI / 180)
          const x = centerX + Math.cos(rad) * r
          const y = centerY + Math.sin(rad) * r

          ctx.beginPath()
          ctx.arc(x, y, 6, 0, Math.PI * 2)
          ctx.fillStyle = color
          ctx.fill()
          ctx.strokeStyle = 'white'
          ctx.lineWidth = 2
          ctx.stroke()

          // Hour label
          ctx.fillStyle = '#334155'
          ctx.font = '9px system-ui'
          ctx.textAlign = 'center'
          ctx.fillText(`${pos.hour}:00`, x, y - 12)
        }
      })
    })

    // Draw center point (you are here)
    ctx.beginPath()
    ctx.arc(centerX, centerY, 4, 0, Math.PI * 2)
    ctx.fillStyle = '#1e293b'
    ctx.fill()

  }, [sunPaths, latitude])

  // Calculate key solar metrics
  const solarMetrics = useMemo(() => {
    if (!sunPaths) return null

    const summer = sunPaths['Summer Solstice'] || []
    const winter = sunPaths['Winter Solstice'] || []

    const maxSummerAlt = summer.length ? Math.max(...summer.map(p => p.altitude)) : 0
    const maxWinterAlt = winter.length ? Math.max(...winter.map(p => p.altitude)) : 0
    
    const summerNoon = summer.find(p => p.hour === 12) || {}
    const winterNoon = winter.find(p => p.hour === 12) || {}

    // Calculate optimal overhang depth
    const overhangRatio = maxSummerAlt > 0 ? (1 / Math.tan(maxSummerAlt * Math.PI / 180)).toFixed(2) : 0

    return {
      maxSummerAlt: maxSummerAlt.toFixed(1),
      maxWinterAlt: maxWinterAlt.toFixed(1),
      summerAzimuth: summerNoon.azimuth?.toFixed(1) || 'N/A',
      winterAzimuth: winterNoon.azimuth?.toFixed(1) || 'N/A',
      summerDaylightHours: summer.length,
      winterDaylightHours: winter.length,
      overhangRatio
    }
  }, [sunPaths])

  return (
    <div className="p-6 bg-white rounded-xl border border-slate-200 animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/30">
            <Sun className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-800">Solar Path Analysis</h3>
            <p className="text-sm text-slate-500">Sun position throughout the year at {latitude?.toFixed(2)}N</p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Sun Path Diagram */}
        <div className="lg:col-span-2">
          <canvas
            ref={canvasRef}
            width={500}
            height={300}
            className="w-full rounded-lg border border-slate-200"
          />

          {/* Legend */}
          <div className="mt-4 flex flex-wrap gap-4 justify-center">
            {SEASONS.map(({ name, color }) => (
              <div key={name} className="flex items-center gap-2">
                <div 
                  className="w-4 h-1 rounded"
                  style={{ backgroundColor: color }}
                />
                <span className="text-xs text-slate-600">{name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Solar Metrics */}
        <div className="space-y-4">
          <h4 className="font-semibold text-slate-800 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-amber-500" />
            Key Solar Metrics
          </h4>

          {solarMetrics && (
            <>
              <div className="p-3 bg-amber-50 rounded-lg border border-amber-100">
                <p className="text-xs text-amber-700 font-medium">Summer Solstice</p>
                <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <p className="text-slate-500 text-xs">Max Altitude</p>
                    <p className="font-semibold text-slate-800">{solarMetrics.maxSummerAlt}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 text-xs">Daylight Hours</p>
                    <p className="font-semibold text-slate-800">{solarMetrics.summerDaylightHours}h</p>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-blue-50 rounded-lg border border-blue-100">
                <p className="text-xs text-blue-700 font-medium">Winter Solstice</p>
                <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <p className="text-slate-500 text-xs">Max Altitude</p>
                    <p className="font-semibold text-slate-800">{solarMetrics.maxWinterAlt}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 text-xs">Daylight Hours</p>
                    <p className="font-semibold text-slate-800">{solarMetrics.winterDaylightHours}h</p>
                  </div>
                </div>
              </div>

              {/* Shading Recommendations */}
              <div className="p-3 bg-green-50 rounded-lg border border-green-100">
                <p className="text-xs text-green-700 font-medium flex items-center gap-1">
                  <ArrowDown className="w-3 h-3" />
                  Shading Design
                </p>
                <div className="mt-2 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">South Overhang Ratio</span>
                    <span className="font-mono font-semibold text-green-700">
                      {solarMetrics.overhangRatio}:1
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    For every 1m of window height, extend overhang {solarMetrics.overhangRatio}m to block summer sun
                  </p>
                </div>
              </div>

              {shading && (
                <div className="p-3 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-600 font-medium">Recommended Shading</p>
                  <ul className="mt-2 space-y-1">
                    <li className="text-xs flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5" />
                      <span>South: Horizontal overhang, {shading.south_overhang_angle || 60} angle</span>
                    </li>
                    <li className="text-xs flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-orange-500 mt-1.5" />
                      <span>East/West: Vertical fins, 0.5:1 spacing ratio</span>
                    </li>
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* PV Potential */}
      <div className="mt-6 p-4 bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border border-amber-200">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-semibold text-amber-800">Photovoltaic Potential</h4>
            <p className="text-sm text-amber-700 mt-1">
              Optimal panel tilt: <strong>{latitude ? Math.abs(latitude * 0.9).toFixed(0) : 30}</strong> 
              facing <strong>{latitude > 0 ? 'South' : 'North'}</strong>
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-amber-600">
              ~{(1400 * 0.85).toFixed(0)}
            </p>
            <p className="text-xs text-amber-600">kWh/kWp/year</p>
          </div>
        </div>
      </div>
    </div>
  )
}
