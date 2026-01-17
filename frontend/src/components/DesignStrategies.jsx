import { useState, useMemo } from 'react'
import { 
  Compass, 
  Home, 
  Sun, 
  CloudSun, 
  Wind, 
  Thermometer, 
  Zap,
  ChevronDown,
  ChevronUp,
  Award,
  DollarSign,
  Leaf,
  Clock,
  Check
} from 'lucide-react'

const CATEGORY_CONFIG = {
  orientation: { icon: Compass, color: 'blue', label: 'Orientation' },
  envelope: { icon: Home, color: 'purple', label: 'Envelope' },
  glazing: { icon: Sun, color: 'amber', label: 'Glazing' },
  shading: { icon: CloudSun, color: 'orange', label: 'Shading' },
  ventilation: { icon: Wind, color: 'sky', label: 'Ventilation' },
  thermal_mass: { icon: Thermometer, color: 'red', label: 'Thermal Mass' },
  renewables: { icon: Zap, color: 'green', label: 'Renewables' }
}

const PRIORITY_CONFIG = {
  critical: { color: 'red', label: 'Critical' },
  high: { color: 'orange', label: 'High' },
  medium: { color: 'amber', label: 'Medium' },
  low: { color: 'blue', label: 'Low' }
}

export default function DesignStrategies({ strategies, onSelectStrategy }) {
  const [expandedId, setExpandedId] = useState(null)
  const [filter, setFilter] = useState('all')
  const [selectedStrategies, setSelectedStrategies] = useState(new Set())

  const filteredStrategies = strategies?.filter(s => {
    if (filter === 'all') return true
    if (filter === 'critical') return s.priority === 'critical' || s.priority === 'high'
    return s.category === filter
  }) || []

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id)
  }

  const toggleSelect = (id) => {
    const newSelected = new Set(selectedStrategies)
    if (newSelected.has(id)) {
      newSelected.delete(id)
    } else {
      newSelected.add(id)
    }
    setSelectedStrategies(newSelected)
  }

  // Calculate totals for selected strategies
  const totals = useMemo(() => {
    const selected = strategies?.filter(s => selectedStrategies.has(s.id)) || []
    return {
      energyImpact: selected.reduce((sum, s) => sum + (s.energy_impact_percent || 0), 0),
      costImpact: selected.reduce((sum, s) => sum + (s.cost_impact_usd_per_m2 || 0), 0),
      carbonReduction: selected.reduce((sum, s) => sum + (s.carbon_reduction_percent || 0), 0),
      count: selected.length
    }
  }, [strategies, selectedStrategies])

  return (
    <div className="p-6 bg-white rounded-xl border border-slate-200 animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-green-500/30">
            <Home className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-800">Design Strategies</h3>
            <p className="text-sm text-slate-500">{strategies?.length || 0} AI-generated recommendations</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-6">
        <button
          onClick={() => setFilter('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            filter === 'all' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          All ({strategies?.length || 0})
        </button>
        <button
          onClick={() => setFilter('critical')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            filter === 'critical' ? 'bg-red-500 text-white' : 'bg-red-50 text-red-600 hover:bg-red-100'
          }`}
        >
          Priority
        </button>
        {Object.entries(CATEGORY_CONFIG).map(([key, config]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filter === key 
                ? `bg-${config.color}-500 text-white` 
                : `bg-${config.color}-50 text-${config.color}-600 hover:bg-${config.color}-100`
            }`}
            style={{
              backgroundColor: filter === key ? `var(--${config.color}-500, #3b82f6)` : undefined
            }}
          >
            {config.label}
          </button>
        ))}
      </div>

      {/* Selected Summary */}
      {selectedStrategies.size > 0 && (
        <div className="mb-6 p-4 bg-green-50 rounded-xl border border-green-200">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-green-800">
              {totals.count} Strategies Selected
            </span>
            <button
              onClick={() => setSelectedStrategies(new Set())}
              className="text-xs text-green-600 hover:text-green-800"
            >
              Clear All
            </button>
          </div>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-green-600">{totals.energyImpact}%</p>
              <p className="text-xs text-green-700">Energy Reduction</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-amber-600">${totals.costImpact}</p>
              <p className="text-xs text-amber-700">Cost/m2</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-emerald-600">{totals.carbonReduction}%</p>
              <p className="text-xs text-emerald-700">Carbon Reduction</p>
            </div>
          </div>
        </div>
      )}

      {/* Strategies List */}
      <div className="space-y-4">
        {filteredStrategies.map((strategy) => {
          const categoryConfig = CATEGORY_CONFIG[strategy.category] || CATEGORY_CONFIG.envelope
          const priorityConfig = PRIORITY_CONFIG[strategy.priority] || PRIORITY_CONFIG.medium
          const Icon = categoryConfig.icon
          const isExpanded = expandedId === strategy.id
          const isSelected = selectedStrategies.has(strategy.id)

          return (
            <div
              key={strategy.id}
              className={`rounded-xl border-2 transition-all ${
                isSelected 
                  ? 'border-green-500 bg-green-50/50' 
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              {/* Header */}
              <div 
                className="p-4 cursor-pointer"
                onClick={() => toggleExpand(strategy.id)}
              >
                <div className="flex items-start gap-4">
                  {/* Select Checkbox */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleSelect(strategy.id)
                    }}
                    className={`mt-1 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                      isSelected 
                        ? 'bg-green-500 border-green-500 text-white' 
                        : 'border-slate-300 hover:border-green-500'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3" />}
                  </button>

                  {/* Category Icon */}
                  <div className={`w-10 h-10 rounded-lg bg-${categoryConfig.color}-100 flex items-center justify-center flex-shrink-0`}
                    style={{ backgroundColor: `var(--${categoryConfig.color}-100, #dbeafe)` }}
                  >
                    <Icon className={`w-5 h-5 text-${categoryConfig.color}-600`} 
                      style={{ color: `var(--${categoryConfig.color}-600, #2563eb)` }}
                    />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-semibold text-slate-800">{strategy.title}</h4>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium bg-${priorityConfig.color}-100 text-${priorityConfig.color}-700`}
                        style={{ 
                          backgroundColor: `var(--${priorityConfig.color}-100, #fee2e2)`,
                          color: `var(--${priorityConfig.color}-700, #b91c1c)`
                        }}
                      >
                        {priorityConfig.label}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-600">
                        {categoryConfig.label}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600 line-clamp-2">
                      {strategy.description}
                    </p>

                    {/* Quick Stats */}
                    <div className="mt-3 flex flex-wrap gap-4">
                      <div className="flex items-center gap-1 text-xs">
                        <Zap className="w-3 h-3 text-amber-500" />
                        <span className="text-slate-600">Energy:</span>
                        <span className="font-semibold text-amber-600">-{strategy.energy_impact_percent}%</span>
                      </div>
                      <div className="flex items-center gap-1 text-xs">
                        <Leaf className="w-3 h-3 text-green-500" />
                        <span className="text-slate-600">Carbon:</span>
                        <span className="font-semibold text-green-600">-{strategy.carbon_reduction_percent}%</span>
                      </div>
                      <div className="flex items-center gap-1 text-xs">
                        <DollarSign className="w-3 h-3 text-blue-500" />
                        <span className="text-slate-600">Cost:</span>
                        <span className={`font-semibold ${strategy.cost_impact_usd_per_m2 < 0 ? 'text-green-600' : 'text-blue-600'}`}>
                          {strategy.cost_impact_usd_per_m2 >= 0 ? '+' : ''}${strategy.cost_impact_usd_per_m2}/m2
                        </span>
                      </div>
                      {strategy.leed_credits?.length > 0 && (
                        <div className="flex items-center gap-1 text-xs">
                          <Award className="w-3 h-3 text-purple-500" />
                          <span className="font-semibold text-purple-600">
                            {strategy.leed_credits.join(', ')}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Expand Icon */}
                  <button className="p-2 text-slate-400">
                    {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Expanded Content */}
              {isExpanded && (
                <div className="px-4 pb-4 border-t border-slate-100 animate-fade-in">
                  <div className="pt-4 grid md:grid-cols-2 gap-6">
                    {/* Specifications */}
                    <div>
                      <h5 className="text-sm font-semibold text-slate-700 mb-3">Technical Specifications</h5>
                      <div className="space-y-2">
                        {strategy.specifications && Object.entries(strategy.specifications).map(([key, value]) => (
                          <div key={key} className="flex justify-between text-sm p-2 bg-slate-50 rounded-lg">
                            <span className="text-slate-600">{key.replace(/_/g, ' ')}</span>
                            <span className="font-mono font-medium text-slate-800">{value}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Implementation */}
                    <div>
                      <h5 className="text-sm font-semibold text-slate-700 mb-3">Implementation</h5>
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-sm">
                          <Clock className="w-4 h-4 text-slate-400" />
                          <span className="text-slate-600">Phase:</span>
                          <span className="font-medium text-slate-800 capitalize">
                            {strategy.implementation_phase?.replace(/_/g, ' ')}
                          </span>
                        </div>

                        {strategy.leed_credits?.length > 0 && (
                          <div className="p-3 bg-purple-50 rounded-lg">
                            <p className="text-xs font-medium text-purple-700 mb-2">LEED Credits</p>
                            <div className="flex flex-wrap gap-2">
                              {strategy.leed_credits.map((credit) => (
                                <span 
                                  key={credit}
                                  className="px-2 py-1 bg-purple-200 text-purple-800 rounded text-xs font-medium"
                                >
                                  {credit}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {filteredStrategies.length === 0 && (
        <div className="text-center py-8 text-slate-500">
          No strategies match the current filter.
        </div>
      )}
    </div>
  )
}

