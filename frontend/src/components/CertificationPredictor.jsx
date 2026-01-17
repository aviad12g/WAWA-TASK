import { useState, useEffect } from 'react'
import { Award, ChevronRight, Target, TrendingUp, AlertCircle } from 'lucide-react'
import { 
  RadialBarChart, 
  RadialBar, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip
} from 'recharts'

const CERTIFICATION_LEVELS = [
  { name: 'Certified', min: 40, color: '#94a3b8' },
  { name: 'Silver', min: 50, color: '#a1a1aa' },
  { name: 'Gold', min: 60, color: '#fbbf24' },
  { name: 'Platinum', min: 80, color: '#a855f7' }
]

const CATEGORY_COLORS = {
  location_transportation: '#3b82f6',
  sustainable_sites: '#22c55e',
  water_efficiency: '#06b6d4',
  energy_atmosphere: '#f59e0b',
  materials_resources: '#8b5cf6',
  indoor_quality: '#ec4899',
  innovation: '#14b8a6',
  regional_priority: '#64748b'
}

const CATEGORY_LABELS = {
  location_transportation: 'Location & Transportation',
  sustainable_sites: 'Sustainable Sites',
  water_efficiency: 'Water Efficiency',
  energy_atmosphere: 'Energy & Atmosphere',
  materials_resources: 'Materials & Resources',
  indoor_quality: 'Indoor Environmental Quality',
  innovation: 'Innovation',
  regional_priority: 'Regional Priority'
}

const CATEGORY_MAX = {
  location_transportation: 16,
  sustainable_sites: 10,
  water_efficiency: 11,
  energy_atmosphere: 33,
  materials_resources: 13,
  indoor_quality: 16,
  innovation: 6,
  regional_priority: 4
}

export default function CertificationPredictor({ analysisData, weatherData }) {
  const [selectedLevel, setSelectedLevel] = useState('Gold')
  
  // Extract certification data from analysis
  const certificationPathway = analysisData?.certification_pathway || {}
  const projectedScore = certificationPathway.projected_score || 68
  const keyCredits = certificationPathway.key_credits || []
  const stretchCredits = certificationPathway.stretch_credits || []
  
  // Calculate category scores from design strategies
  const categoryScores = calculateCategoryScores(analysisData?.design_strategies || [])
  
  // Determine current certification level
  const currentLevel = CERTIFICATION_LEVELS.reduce((acc, level) => {
    return projectedScore >= level.min ? level : acc
  }, CERTIFICATION_LEVELS[0])
  
  // Calculate gap to target
  const targetLevel = CERTIFICATION_LEVELS.find(l => l.name === selectedLevel) || CERTIFICATION_LEVELS[2]
  const gap = Math.max(0, targetLevel.min - projectedScore)
  
  // Prepare chart data
  const pieData = Object.entries(categoryScores).map(([key, value]) => ({
    name: CATEGORY_LABELS[key],
    value: value,
    max: CATEGORY_MAX[key],
    fill: CATEGORY_COLORS[key]
  }))
  
  const radialData = [{
    name: 'Score',
    value: projectedScore,
    fill: currentLevel.color
  }]

  return (
    <div className="p-6 bg-white rounded-xl border border-slate-200 animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/30">
            <Award className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-800">LEED Certification Predictor</h3>
            <p className="text-sm text-slate-500">Based on your design strategies</p>
          </div>
        </div>
        
        {/* Level Selector */}
        <div className="flex gap-2">
          {CERTIFICATION_LEVELS.map((level) => (
            <button
              key={level.name}
              onClick={() => setSelectedLevel(level.name)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                selectedLevel === level.name
                  ? 'bg-slate-800 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {level.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Score Gauge */}
        <div className="text-center">
          <div className="h-48 relative">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart
                innerRadius="60%"
                outerRadius="100%"
                data={radialData}
                startAngle={180}
                endAngle={0}
              >
                <RadialBar
                  background={{ fill: '#f1f5f9' }}
                  dataKey="value"
                  cornerRadius={10}
                  max={110}
                />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-bold" style={{ color: currentLevel.color }}>
                {projectedScore}
              </span>
              <span className="text-sm text-slate-500">of 110 points</span>
            </div>
          </div>
          
          <div 
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-white font-semibold"
            style={{ backgroundColor: currentLevel.color }}
          >
            <Award className="w-4 h-4" />
            LEED {currentLevel.name}
          </div>
          
          {gap > 0 && (
            <p className="mt-3 text-sm text-slate-600">
              <span className="font-semibold text-amber-600">{gap} more points</span> needed for {selectedLevel}
            </p>
          )}
        </div>

        {/* Category Breakdown */}
        <div>
          <h4 className="text-sm font-semibold text-slate-700 mb-3">Category Scores</h4>
          <div className="space-y-2">
            {Object.entries(categoryScores).map(([key, value]) => (
              <div key={key} className="flex items-center gap-2">
                <div 
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: CATEGORY_COLORS[key] }}
                />
                <span className="text-xs text-slate-600 flex-1 truncate">
                  {CATEGORY_LABELS[key]}
                </span>
                <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-500"
                    style={{ 
                      width: `${(value / CATEGORY_MAX[key]) * 100}%`,
                      backgroundColor: CATEGORY_COLORS[key]
                    }}
                  />
                </div>
                <span className="text-xs font-medium text-slate-800 w-10 text-right">
                  {value}/{CATEGORY_MAX[key]}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Key Credits */}
        <div>
          <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
            <Target className="w-4 h-4 text-green-500" />
            Key Credits to Pursue
          </h4>
          <div className="space-y-2">
            {keyCredits.slice(0, 5).map((credit, idx) => (
              <div 
                key={idx}
                className="p-2 bg-green-50 rounded-lg border border-green-100"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-green-800">{credit.id}</span>
                  <span className="text-xs font-bold text-green-600">+{credit.points} pts</span>
                </div>
                <p className="text-xs text-green-700 mt-1 line-clamp-2">{credit.strategy}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stretch Goals */}
      {stretchCredits.length > 0 && (
        <div className="mt-6 p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl border border-purple-100">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-5 h-5 text-purple-500" />
            <h4 className="font-semibold text-purple-800">Stretch Goals for Higher Certification</h4>
          </div>
          <div className="grid md:grid-cols-3 gap-3">
            {stretchCredits.map((credit, idx) => (
              <div 
                key={idx}
                className="flex items-start gap-2 p-2 bg-white/60 rounded-lg"
              >
                <ChevronRight className="w-4 h-4 text-purple-400 mt-0.5 flex-shrink-0" />
                <span className="text-xs text-purple-700">{credit}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* WELL Building Standard Teaser */}
      <div className="mt-6 p-4 bg-slate-50 rounded-xl border border-slate-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-sky-100 flex items-center justify-center">
              <Award className="w-5 h-5 text-sky-600" />
            </div>
            <div>
              <p className="font-medium text-slate-800">WELL Building Standard</p>
              <p className="text-xs text-slate-500">Optimize for occupant health & wellness</p>
            </div>
          </div>
          <button className="px-4 py-2 text-sm font-medium text-sky-600 hover:bg-sky-50 rounded-lg transition-colors">
            Analyze WELL Score
          </button>
        </div>
      </div>
    </div>
  )
}

function calculateCategoryScores(strategies) {
  const scores = {
    location_transportation: 5,
    sustainable_sites: 3,
    water_efficiency: 5,
    energy_atmosphere: 8,
    materials_resources: 4,
    indoor_quality: 6,
    innovation: 2,
    regional_priority: 2
  }
  
  // Enhance scores based on strategies
  strategies.forEach(strategy => {
    const leedCredits = strategy.leed_credits || []
    const energyImpact = strategy.energy_impact_percent || 0
    
    leedCredits.forEach(credit => {
      if (credit.startsWith('EA')) {
        scores.energy_atmosphere = Math.min(CATEGORY_MAX.energy_atmosphere, scores.energy_atmosphere + Math.floor(energyImpact / 8))
      }
      if (credit.startsWith('EQ')) {
        scores.indoor_quality = Math.min(CATEGORY_MAX.indoor_quality, scores.indoor_quality + 2)
      }
      if (credit.startsWith('SS')) {
        scores.sustainable_sites = Math.min(CATEGORY_MAX.sustainable_sites, scores.sustainable_sites + 1)
      }
      if (credit.startsWith('MR')) {
        scores.materials_resources = Math.min(CATEGORY_MAX.materials_resources, scores.materials_resources + 1)
      }
    })
    
    if (strategy.category === 'renewables') {
      scores.energy_atmosphere = Math.min(CATEGORY_MAX.energy_atmosphere, scores.energy_atmosphere + 3)
    }
  })
  
  return scores
}
