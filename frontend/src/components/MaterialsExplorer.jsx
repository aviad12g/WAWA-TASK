import { useState } from 'react'
import { Package, Leaf, DollarSign, Zap, ChevronDown, Check, ArrowRight } from 'lucide-react'

const MATERIALS_DB = {
  insulation: [
    {
      name: "Mineral Wool",
      r_value_per_inch: 3.7,
      embodied_carbon: 1.2,
      cost_per_m2: 25,
      fire_rating: "A1",
      moisture_resistant: true,
      best_for: ["cold", "temperate"],
      description: "Non-combustible, excellent acoustic properties, made from recycite"
    },
    {
      name: "EPS Foam",
      r_value_per_inch: 4.0,
      embodied_carbon: 3.3,
      cost_per_m2: 18,
      fire_rating: "E",
      moisture_resistant: true,
      best_for: ["all"],
      description: "Lightweight, cost-effective, good moisture resistance"
    },
    {
      name: "Cork",
      r_value_per_inch: 3.6,
      embodied_carbon: -0.8,
      cost_per_m2: 45,
      fire_rating: "E",
      moisture_resistant: true,
      best_for: ["temperate", "mediterranean"],
      description: "Carbon-negative, natural, excellent for Mediterranean climates"
    },
    {
      name: "Cellulose",
      r_value_per_inch: 3.5,
      embodied_carbon: 0.1,
      cost_per_m2: 15,
      fire_rating: "B",
      moisture_resistant: false,
      best_for: ["cold", "temperate"],
      description: "Made from recycled paper, very low embodied carbon"
    },
    {
      name: "Aerogel Blanket",
      r_value_per_inch: 10.0,
      embodied_carbon: 4.5,
      cost_per_m2: 180,
      fire_rating: "A2",
      moisture_resistant: true,
      best_for: ["all", "space-constrained"],
      description: "Highest R-value per inch, ideal for space-constrained applications"
    }
  ],
  glazing: [
    {
      name: "Double Glazing (Low-E)",
      u_value: 1.4,
      shgc: 0.42,
      vlt: 0.70,
      embodied_carbon: 25,
      cost_per_m2: 120,
      best_for: ["temperate", "cold"],
      description: "Standard high-performance option for most climates"
    },
    {
      name: "Triple Glazing (Low-E Argon)",
      u_value: 0.8,
      shgc: 0.35,
      vlt: 0.62,
      embodied_carbon: 38,
      cost_per_m2: 220,
      best_for: ["cold", "passive house"],
      description: "Premium thermal performance for cold climates"
    },
    {
      name: "Solar Control Glass",
      u_value: 1.1,
      shgc: 0.25,
      vlt: 0.50,
      embodied_carbon: 30,
      cost_per_m2: 150,
      best_for: ["hot", "tropical"],
      description: "Blocks solar heat gain while maintaining views"
    },
    {
      name: "Electrochromic Glass",
      u_value: 1.2,
      shgc_range: "0.09-0.41",
      vlt_range: "0.02-0.60",
      embodied_carbon: 45,
      cost_per_m2: 650,
      best_for: ["all", "high-performance"],
      description: "Dynamically adjustable tint, eliminates need for blinds"
    }
  ],
  shading: [
    {
      name: "External Aluminum Louvers",
      shading_coefficient: 0.85,
      embodied_carbon: 8.2,
      cost_per_m2: 280,
      durability_years: 30,
      maintenance: "low",
      description: "Durable, adjustable, classic solution for external shading"
    },
    {
      name: "Perforated Metal Screen",
      shading_coefficient: 0.70,
      embodied_carbon: 6.5,
      cost_per_m2: 220,
      durability_years: 25,
      maintenance: "low",
      description: "Modern aesthetic, maintains outward views"
    },
    {
      name: "Timber Brise-Soleil",
      shading_coefficient: 0.75,
      embodied_carbon: -1.2,
      cost_per_m2: 350,
      durability_years: 20,
      maintenance: "medium",
      description: "Warm aesthetic, carbon-negative material"
    },
    {
      name: "Living Green Facade",
      shading_coefficient: 0.80,
      embodied_carbon: -5.0,
      cost_per_m2: 450,
      durability_years: 15,
      maintenance: "high",
      description: "Cooling, biodiversity, air quality, unique aesthetic",
      additional_benefits: ["air quality", "biodiversity", "aesthetics"]
    }
  ],
  structure: [
    {
      name: "Reinforced Concrete",
      embodied_carbon: 0.15,
      cost_per_m3: 150,
      fire_rating: "120min",
      thermal_mass: "high",
      description: "High thermal mass, excellent fire performance"
    },
    {
      name: "Cross-Laminated Timber (CLT)",
      embodied_carbon: -0.7,
      cost_per_m3: 450,
      fire_rating: "90min",
      thermal_mass: "medium",
      description: "Carbon-negative, fast construction, beautiful exposed finish"
    },
    {
      name: "Steel Frame",
      embodied_carbon: 1.55,
      cost_per_m3: 280,
      fire_rating: "requires protection",
      thermal_mass: "low",
      description: "Long spans, flexible layouts, requires fire protection"
    },
    {
      name: "Low-Carbon Concrete",
      embodied_carbon: 0.08,
      cost_per_m3: 180,
      fire_rating: "120min",
      thermal_mass: "high",
      description: "50% less carbon than standard concrete, same performance"
    }
  ]
}

const CATEGORY_ICONS = {
  insulation: "thermometer",
  glazing: "sun",
  shading: "cloud-sun",
  structure: "building"
}

export default function MaterialsExplorer({ climateZone, onSelectMaterial }) {
  const [selectedCategory, setSelectedCategory] = useState('insulation')
  const [sortBy, setSortBy] = useState('carbon')
  const [selectedMaterial, setSelectedMaterial] = useState(null)
  const [compareMode, setCompareMode] = useState(false)
  const [compareList, setCompareList] = useState([])

  const materials = MATERIALS_DB[selectedCategory] || []
  
  // Sort materials
  const sortedMaterials = [...materials].sort((a, b) => {
    switch (sortBy) {
      case 'carbon':
        return a.embodied_carbon - b.embodied_carbon
      case 'cost':
        return (a.cost_per_m2 || a.cost_per_m3 || 0) - (b.cost_per_m2 || b.cost_per_m3 || 0)
      case 'performance':
        if (selectedCategory === 'insulation') return b.r_value_per_inch - a.r_value_per_inch
        if (selectedCategory === 'glazing') return a.u_value - b.u_value
        return 0
      default:
        return 0
    }
  })

  const toggleCompare = (material) => {
    if (compareList.find(m => m.name === material.name)) {
      setCompareList(compareList.filter(m => m.name !== material.name))
    } else if (compareList.length < 3) {
      setCompareList([...compareList, material])
    }
  }

  const getCarbonBadge = (carbon) => {
    if (carbon < 0) return { color: 'bg-green-500', text: 'Carbon Negative' }
    if (carbon < 1) return { color: 'bg-green-400', text: 'Very Low' }
    if (carbon < 3) return { color: 'bg-amber-400', text: 'Moderate' }
    return { color: 'bg-red-400', text: 'High' }
  }

  return (
    <div className="p-6 bg-white rounded-xl border border-slate-200 animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center shadow-lg shadow-purple-500/30">
            <Package className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-800">Materials & Carbon Database</h3>
            <p className="text-sm text-slate-500">Select materials optimized for your climate</p>
          </div>
        </div>
        
        <button
          onClick={() => setCompareMode(!compareMode)}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            compareMode 
              ? 'bg-purple-500 text-white' 
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          {compareMode ? `Comparing ${compareList.length}` : 'Compare Materials'}
        </button>
      </div>

      {/* Category Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {Object.keys(MATERIALS_DB).map((category) => (
          <button
            key={category}
            onClick={() => {
              setSelectedCategory(category)
              setSelectedMaterial(null)
            }}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
              selectedCategory === category
                ? 'bg-slate-800 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {category.charAt(0).toUpperCase() + category.slice(1)}
          </button>
        ))}
      </div>

      {/* Sort Options */}
      <div className="flex items-center gap-4 mb-4">
        <span className="text-sm text-slate-500">Sort by:</span>
        {['carbon', 'cost', 'performance'].map((option) => (
          <button
            key={option}
            onClick={() => setSortBy(option)}
            className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
              sortBy === option
                ? 'bg-green-100 text-green-700'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {option === 'carbon' && <Leaf className="w-3 h-3" />}
            {option === 'cost' && <DollarSign className="w-3 h-3" />}
            {option === 'performance' && <Zap className="w-3 h-3" />}
            {option.charAt(0).toUpperCase() + option.slice(1)}
          </button>
        ))}
      </div>

      {/* Materials Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sortedMaterials.map((material) => {
          const carbonBadge = getCarbonBadge(material.embodied_carbon)
          const isSelected = selectedMaterial?.name === material.name
          const isComparing = compareList.find(m => m.name === material.name)
          
          return (
            <div
              key={material.name}
              onClick={() => !compareMode && setSelectedMaterial(material)}
              className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all ${
                isSelected
                  ? 'border-green-500 bg-green-50'
                  : isComparing
                  ? 'border-purple-500 bg-purple-50'
                  : 'border-slate-200 hover:border-slate-300 hover:shadow-md'
              }`}
            >
              {compareMode && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    toggleCompare(material)
                  }}
                  className={`absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center ${
                    isComparing ? 'bg-purple-500 text-white' : 'bg-slate-200'
                  }`}
                >
                  {isComparing && <Check className="w-4 h-4" />}
                </button>
              )}

              <h4 className="font-semibold text-slate-800">{material.name}</h4>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">{material.description}</p>

              <div className="mt-3 flex flex-wrap gap-2">
                <span className={`px-2 py-0.5 rounded-full text-xs text-white ${carbonBadge.color}`}>
                  {material.embodied_carbon} kgCO2e
                </span>
                <span className="px-2 py-0.5 rounded-full text-xs bg-slate-200 text-slate-700">
                  ${material.cost_per_m2 || material.cost_per_m3}/m{material.cost_per_m2 ? '2' : '3'}
                </span>
              </div>

              {/* Key Metrics */}
              <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                {material.r_value_per_inch && (
                  <div>
                    <span className="text-slate-500">R-value:</span>
                    <span className="ml-1 font-medium">{material.r_value_per_inch}/inch</span>
                  </div>
                )}
                {material.u_value && (
                  <div>
                    <span className="text-slate-500">U-value:</span>
                    <span className="ml-1 font-medium">{material.u_value}</span>
                  </div>
                )}
                {material.shgc && (
                  <div>
                    <span className="text-slate-500">SHGC:</span>
                    <span className="ml-1 font-medium">{material.shgc}</span>
                  </div>
                )}
                {material.shading_coefficient && (
                  <div>
                    <span className="text-slate-500">Shading:</span>
                    <span className="ml-1 font-medium">{(material.shading_coefficient * 100).toFixed(0)}%</span>
                  </div>
                )}
                {material.fire_rating && (
                  <div>
                    <span className="text-slate-500">Fire:</span>
                    <span className="ml-1 font-medium">{material.fire_rating}</span>
                  </div>
                )}
                {material.thermal_mass && (
                  <div>
                    <span className="text-slate-500">Mass:</span>
                    <span className="ml-1 font-medium">{material.thermal_mass}</span>
                  </div>
                )}
              </div>

              {/* Best For */}
              {material.best_for && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {material.best_for.map((climate) => (
                    <span 
                      key={climate}
                      className={`px-2 py-0.5 rounded text-xs ${
                        climateZone?.toLowerCase().includes(climate.toLowerCase())
                          ? 'bg-green-100 text-green-700 font-medium'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {climate}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Comparison Panel */}
      {compareMode && compareList.length > 1 && (
        <div className="mt-6 p-4 bg-purple-50 rounded-xl border border-purple-200">
          <h4 className="font-semibold text-purple-800 mb-4">Material Comparison</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-purple-200">
                  <th className="text-left py-2 px-3 text-purple-700">Property</th>
                  {compareList.map((m) => (
                    <th key={m.name} className="text-left py-2 px-3 text-purple-700">{m.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-purple-100">
                  <td className="py-2 px-3 text-slate-600">Embodied Carbon</td>
                  {compareList.map((m) => (
                    <td key={m.name} className="py-2 px-3 font-medium">
                      <span className={m.embodied_carbon < 0 ? 'text-green-600' : ''}>
                        {m.embodied_carbon} kgCO2e
                      </span>
                    </td>
                  ))}
                </tr>
                <tr className="border-b border-purple-100">
                  <td className="py-2 px-3 text-slate-600">Cost</td>
                  {compareList.map((m) => (
                    <td key={m.name} className="py-2 px-3 font-medium">
                      ${m.cost_per_m2 || m.cost_per_m3}
                    </td>
                  ))}
                </tr>
                {selectedCategory === 'insulation' && (
                  <tr>
                    <td className="py-2 px-3 text-slate-600">R-Value/inch</td>
                    {compareList.map((m) => (
                      <td key={m.name} className="py-2 px-3 font-medium">{m.r_value_per_inch}</td>
                    ))}
                  </tr>
                )}
                {selectedCategory === 'glazing' && (
                  <>
                    <tr className="border-b border-purple-100">
                      <td className="py-2 px-3 text-slate-600">U-Value</td>
                      {compareList.map((m) => (
                        <td key={m.name} className="py-2 px-3 font-medium">{m.u_value}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 px-3 text-slate-600">SHGC</td>
                      {compareList.map((m) => (
                        <td key={m.name} className="py-2 px-3 font-medium">{m.shgc || m.shgc_range}</td>
                      ))}
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Climate Recommendation */}
      {climateZone && (
        <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-100 flex items-center gap-3">
          <Leaf className="w-5 h-5 text-green-600 flex-shrink-0" />
          <p className="text-sm text-green-800">
            <strong>Recommendation:</strong> For your <strong>{climateZone}</strong> climate, 
            prioritize materials with low embodied carbon and {climateZone.includes('hot') || climateZone.includes('Hot') 
              ? 'high solar control performance' 
              : 'high thermal resistance'}.
          </p>
        </div>
      )}
    </div>
  )
}
