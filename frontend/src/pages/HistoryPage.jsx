import { MapPin, Calendar, Building2, Trash2, Eye, ChevronRight } from 'lucide-react'

export default function HistoryPage({ history, onViewAnalysis, onDeleteAnalysis, onClearHistory, onStartNew }) {
  const formatDate = (isoString) => {
    const date = new Date(isoString)
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getBuildingTypeLabel = (type) => {
    const labels = {
      residential: 'Residential',
      office: 'Office Building',
      public: 'Public / Institutional',
      commercial: 'Commercial / Retail',
      industrial: 'Industrial',
      mixed: 'Mixed Use'
    }
    return labels[type] || type
  }

  if (!history || history.length === 0) {
    return (
      <div className="p-8">
        <h1 className="text-3xl font-bold text-slate-800">Analysis History</h1>
        <p className="mt-2 text-slate-600">Your previous climate analyses are saved here.</p>
        
        <div className="mt-8 p-12 bg-white rounded-xl border-2 border-dashed border-slate-200 text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-slate-100 flex items-center justify-center">
            <Calendar className="w-8 h-8 text-slate-400" />
          </div>
          <h3 className="mt-4 text-lg font-semibold text-slate-800">No analyses yet</h3>
          <p className="mt-2 text-slate-500 max-w-sm mx-auto">
            Start your first climate analysis to see it saved here for future reference.
          </p>
          <button 
            onClick={onStartNew}
            className="mt-6 btn-primary"
          >
            Start Your First Analysis
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Analysis History</h1>
          <p className="mt-2 text-slate-600">
            {history.length} saved {history.length === 1 ? 'analysis' : 'analyses'}
          </p>
        </div>
        
        <button 
          onClick={onClearHistory}
          className="flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
        >
          <Trash2 className="w-4 h-4" />
          Clear All
        </button>
      </div>

      <div className="grid gap-4">
        {history.map((item, index) => (
          <div 
            key={item.id}
            className="group p-6 bg-white rounded-xl border border-slate-200 hover:shadow-lg hover:border-green-200 transition-all animate-fade-in"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-semibold text-slate-800">
                    {item.projectName}
                  </h3>
                  <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-700 rounded-full">
                    {getBuildingTypeLabel(item.buildingType)}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-500">
                  <div className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    <span className="truncate max-w-xs">
                      {item.geocode?.display_name || item.location}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    <span>{formatDate(item.timestamp)}</span>
                  </div>
                </div>

                {/* Quick Stats */}
                <div className="mt-4 flex gap-4">
                  <div className="px-3 py-2 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-500">Avg Temp</p>
                    <p className="text-sm font-semibold text-slate-800">
                      {item.weather?.annual_avg_temp || '--'}C
                    </p>
                  </div>
                  <div className="px-3 py-2 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-500">Wind</p>
                    <p className="text-sm font-semibold text-slate-800">
                      {item.weather?.dominant_wind_direction || '--'}
                    </p>
                  </div>
                  <div className="px-3 py-2 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-500">Recommendations</p>
                    <p className="text-sm font-semibold text-slate-800">
                      {item.analysis?.recommendations?.length || 0}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => onViewAnalysis(item)}
                  className="flex items-center gap-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                >
                  <Eye className="w-4 h-4" />
                  View
                </button>
                <button
                  onClick={() => onDeleteAnalysis(item.id)}
                  className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Preview of site analysis */}
            {item.analysis?.site_analysis && (
              <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-100">
                <p className="text-sm text-green-800 line-clamp-2">
                  {item.analysis.site_analysis}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
