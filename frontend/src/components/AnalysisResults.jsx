import { Lightbulb, Sun, Wind, Droplets, Thermometer, ChevronRight } from 'lucide-react'

const categoryIcons = {
  solar: Sun,
  thermal: Thermometer,
  ventilation: Wind,
  water: Droplets
}

const categoryColors = {
  solar: { bg: 'bg-amber-100', text: 'text-amber-600', border: 'border-amber-200' },
  thermal: { bg: 'bg-red-100', text: 'text-red-600', border: 'border-red-200' },
  ventilation: { bg: 'bg-sky-100', text: 'text-sky-600', border: 'border-sky-200' },
  water: { bg: 'bg-cyan-100', text: 'text-cyan-600', border: 'border-cyan-200' }
}

export default function AnalysisResults({ data }) {
  if (!data) return null

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Site Analysis Summary */}
      <div className="p-6 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl border border-green-200">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-green-500 flex items-center justify-center flex-shrink-0 shadow-lg shadow-green-500/30">
            <Lightbulb className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-green-900">AI Climate Analysis</h3>
            <p className="mt-2 text-green-800 leading-relaxed">
              {data.site_analysis}
            </p>
          </div>
        </div>
      </div>

      {/* Recommendations */}
      <div className="p-6 bg-white rounded-xl border border-slate-200">
        <h3 className="text-lg font-bold text-slate-900 mb-4">Design Recommendations</h3>
        
        <div className="grid gap-4">
          {data.recommendations?.map((rec, index) => {
            const category = rec.category || 'thermal'
            const Icon = categoryIcons[category] || Thermometer
            const colors = categoryColors[category] || categoryColors.thermal

            return (
              <div 
                key={index}
                className={`group p-5 rounded-xl border ${colors.border} bg-white hover:shadow-md transition-all cursor-pointer`}
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-lg ${colors.bg} flex items-center justify-center flex-shrink-0`}>
                    <Icon className={`w-5 h-5 ${colors.text}`} />
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-slate-900">{rec.title}</h4>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        rec.impact === 'high' ? 'impact-high' :
                        rec.impact === 'medium' ? 'impact-medium' : 'impact-low'
                      }`}>
                        {rec.impact} impact
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {rec.description}
                    </p>
                    
                    <div className="mt-3 flex items-center gap-2">
                      <span className={`text-xs font-medium px-2 py-1 rounded ${colors.bg} ${colors.text}`}>
                        {category}
                      </span>
                      <span className="text-xs text-slate-400 group-hover:text-green-600 transition-colors flex items-center gap-1 ml-auto">
                        Learn more <ChevronRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
