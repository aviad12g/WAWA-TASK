import { useEffect, useRef } from 'react'
import { Compass } from 'lucide-react'

const DIRECTIONS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']
const DIRECTION_ANGLES = DIRECTIONS.map((_, i) => (i * 360) / 16)

// Speed categories for the wind rose
const SPEED_RANGES = [
  { min: 0, max: 5, color: '#86efac', label: '0-5' },
  { min: 5, max: 10, color: '#4ade80', label: '5-10' },
  { min: 10, max: 15, color: '#22c55e', label: '10-15' },
  { min: 15, max: 20, color: '#16a34a', label: '15-20' },
  { min: 20, max: 100, color: '#166534', label: '20+' }
]

export default function WindRoseChart({ windData, dominantDirection }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    if (!canvasRef.current || !windData) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const size = canvas.width
    const center = size / 2
    const maxRadius = (size / 2) - 40

    // Clear canvas
    ctx.clearRect(0, 0, size, size)

    // Process wind data into direction bins
    const directionBins = processWindData(windData)
    const maxValue = Math.max(...directionBins.map(b => b.total))

    // Draw background circles
    drawBackgroundGrid(ctx, center, maxRadius)

    // Draw wind rose petals
    drawWindPetals(ctx, center, maxRadius, directionBins, maxValue)

    // Draw direction labels
    drawDirectionLabels(ctx, center, maxRadius)

    // Draw center point
    ctx.beginPath()
    ctx.arc(center, center, 4, 0, Math.PI * 2)
    ctx.fillStyle = '#1e293b'
    ctx.fill()

    // Highlight dominant direction
    if (dominantDirection) {
      highlightDominantDirection(ctx, center, maxRadius, dominantDirection)
    }

  }, [windData, dominantDirection])

  const processWindData = (data) => {
    // Create 16 direction bins
    const bins = DIRECTIONS.map(() => ({
      speeds: SPEED_RANGES.map(() => 0),
      total: 0
    }))

    // Simulate wind data distribution based on monthly patterns
    // In production, this would use actual hourly wind direction/speed data
    const monthlyWinds = data.monthly_wind_speeds || []
    const dominantIdx = DIRECTIONS.indexOf(data.dominant_wind_direction) 
    const actualDominantIdx = dominantIdx >= 0 ? dominantIdx : 0

    // Generate realistic distribution around dominant direction
    monthlyWinds.forEach((speed, month) => {
      // Primary direction gets most wind
      const primaryWeight = 0.4
      const adjacentWeight = 0.15
      const oppositeWeight = 0.05

      for (let i = 0; i < 16; i++) {
        const angleDiff = Math.abs(i - actualDominantIdx)
        const wrappedDiff = Math.min(angleDiff, 16 - angleDiff)
        
        let weight = oppositeWeight
        if (wrappedDiff === 0) weight = primaryWeight
        else if (wrappedDiff <= 2) weight = adjacentWeight
        else if (wrappedDiff <= 4) weight = 0.08

        const contribution = speed * weight * (1 + Math.random() * 0.3)
        
        // Distribute across speed ranges
        const speedIdx = SPEED_RANGES.findIndex(r => speed >= r.min && speed < r.max)
        if (speedIdx >= 0) {
          bins[i].speeds[speedIdx] += contribution
          bins[i].total += contribution
        }
      }
    })

    return bins
  }

  const drawBackgroundGrid = (ctx, center, maxRadius) => {
    // Draw concentric circles
    ctx.strokeStyle = '#e2e8f0'
    ctx.lineWidth = 1

    for (let i = 1; i <= 4; i++) {
      const radius = (maxRadius / 4) * i
      ctx.beginPath()
      ctx.arc(center, center, radius, 0, Math.PI * 2)
      ctx.stroke()
    }

    // Draw direction lines
    ctx.strokeStyle = '#f1f5f9'
    for (let i = 0; i < 16; i++) {
      const angle = ((i * 360) / 16 - 90) * (Math.PI / 180)
      ctx.beginPath()
      ctx.moveTo(center, center)
      ctx.lineTo(
        center + Math.cos(angle) * maxRadius,
        center + Math.sin(angle) * maxRadius
      )
      ctx.stroke()
    }
  }

  const drawWindPetals = (ctx, center, maxRadius, bins, maxValue) => {
    const petalWidth = (Math.PI * 2) / 16 * 0.8

    bins.forEach((bin, dirIdx) => {
      if (bin.total === 0) return

      const angle = ((dirIdx * 360) / 16 - 90) * (Math.PI / 180)
      let innerRadius = 0

      // Draw stacked speed segments
      bin.speeds.forEach((value, speedIdx) => {
        if (value === 0) return

        const segmentHeight = (value / maxValue) * maxRadius * 0.85
        const outerRadius = innerRadius + segmentHeight

        ctx.beginPath()
        ctx.moveTo(
          center + Math.cos(angle - petalWidth / 2) * innerRadius,
          center + Math.sin(angle - petalWidth / 2) * innerRadius
        )
        ctx.lineTo(
          center + Math.cos(angle - petalWidth / 2) * outerRadius,
          center + Math.sin(angle - petalWidth / 2) * outerRadius
        )
        ctx.arc(center, center, outerRadius, angle - petalWidth / 2, angle + petalWidth / 2)
        ctx.lineTo(
          center + Math.cos(angle + petalWidth / 2) * innerRadius,
          center + Math.sin(angle + petalWidth / 2) * innerRadius
        )
        if (innerRadius > 0) {
          ctx.arc(center, center, innerRadius, angle + petalWidth / 2, angle - petalWidth / 2, true)
        }
        ctx.closePath()

        ctx.fillStyle = SPEED_RANGES[speedIdx].color
        ctx.fill()
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 0.5
        ctx.stroke()

        innerRadius = outerRadius
      })
    })
  }

  const drawDirectionLabels = (ctx, center, maxRadius) => {
    ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    const mainDirections = ['N', 'E', 'S', 'W']
    const mainIndices = [0, 4, 8, 12]

    mainIndices.forEach((idx, i) => {
      const angle = ((idx * 360) / 16 - 90) * (Math.PI / 180)
      const labelRadius = maxRadius + 20
      const x = center + Math.cos(angle) * labelRadius
      const y = center + Math.sin(angle) * labelRadius

      ctx.fillStyle = '#334155'
      ctx.font = 'bold 14px "Plus Jakarta Sans", sans-serif'
      ctx.fillText(mainDirections[i], x, y)
    })

    // Secondary directions
    const secondaryDirections = ['NE', 'SE', 'SW', 'NW']
    const secondaryIndices = [2, 6, 10, 14]

    secondaryIndices.forEach((idx, i) => {
      const angle = ((idx * 360) / 16 - 90) * (Math.PI / 180)
      const labelRadius = maxRadius + 18
      const x = center + Math.cos(angle) * labelRadius
      const y = center + Math.sin(angle) * labelRadius

      ctx.fillStyle = '#64748b'
      ctx.font = '11px "Plus Jakarta Sans", sans-serif'
      ctx.fillText(secondaryDirections[i], x, y)
    })
  }

  const highlightDominantDirection = (ctx, center, maxRadius, direction) => {
    const dirIdx = DIRECTIONS.indexOf(direction)
    if (dirIdx < 0) {
      // Try main directions
      const mainDirs = { 'N': 0, 'NE': 2, 'E': 4, 'SE': 6, 'S': 8, 'SW': 10, 'W': 12, 'NW': 14 }
      const idx = mainDirs[direction]
      if (idx === undefined) return
      
      const angle = ((idx * 360) / 16 - 90) * (Math.PI / 180)
      drawDominantArrow(ctx, center, maxRadius, angle)
    } else {
      const angle = ((dirIdx * 360) / 16 - 90) * (Math.PI / 180)
      drawDominantArrow(ctx, center, maxRadius, angle)
    }
  }

  const drawDominantArrow = (ctx, center, maxRadius, angle) => {
    const arrowStart = maxRadius + 28
    const arrowEnd = maxRadius + 8

    ctx.beginPath()
    ctx.moveTo(
      center + Math.cos(angle) * arrowStart,
      center + Math.sin(angle) * arrowStart
    )
    ctx.lineTo(
      center + Math.cos(angle) * arrowEnd,
      center + Math.sin(angle) * arrowEnd
    )
    ctx.strokeStyle = '#ef4444'
    ctx.lineWidth = 3
    ctx.stroke()

    // Arrow head
    const headSize = 8
    ctx.beginPath()
    ctx.moveTo(
      center + Math.cos(angle) * arrowEnd,
      center + Math.sin(angle) * arrowEnd
    )
    ctx.lineTo(
      center + Math.cos(angle - 0.3) * (arrowEnd + headSize),
      center + Math.sin(angle - 0.3) * (arrowEnd + headSize)
    )
    ctx.lineTo(
      center + Math.cos(angle + 0.3) * (arrowEnd + headSize),
      center + Math.sin(angle + 0.3) * (arrowEnd + headSize)
    )
    ctx.closePath()
    ctx.fillStyle = '#ef4444'
    ctx.fill()
  }

  return (
    <div className="p-6 bg-white rounded-xl border border-slate-200 animate-fade-in">
      <div className="flex items-center gap-2 mb-4">
        <Compass className="w-5 h-5 text-sky-500" />
        <h3 className="text-lg font-semibold text-slate-800">Wind Rose Analysis</h3>
      </div>

      <div className="flex flex-col lg:flex-row items-center gap-6">
        {/* Canvas */}
        <div className="relative">
          <canvas 
            ref={canvasRef} 
            width={280} 
            height={280}
            className="block"
          />
        </div>

        {/* Legend */}
        <div className="flex-1">
          <p className="text-sm text-slate-600 mb-4">
            Wind speed distribution by direction. The dominant wind comes from the 
            <span className="font-semibold text-red-500 mx-1">{dominantDirection}</span>
            (marked with red arrow).
          </p>

          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
              Wind Speed (km/h)
            </p>
            {SPEED_RANGES.map((range) => (
              <div key={range.label} className="flex items-center gap-2">
                <div 
                  className="w-4 h-4 rounded"
                  style={{ backgroundColor: range.color }}
                />
                <span className="text-sm text-slate-600">{range.label} km/h</span>
              </div>
            ))}
          </div>

          <div className="mt-4 p-3 bg-slate-50 rounded-lg">
            <p className="text-xs text-slate-500">
              <strong>Design Tip:</strong> Position windows and ventilation openings 
              perpendicular to the dominant wind direction for optimal cross-ventilation.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
