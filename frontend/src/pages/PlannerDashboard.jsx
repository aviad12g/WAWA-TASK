import { useState, useEffect } from 'react'
import { MapPin, Building2, Loader2, AlertCircle, CheckCircle2, Sliders, ChevronDown } from 'lucide-react'
import InputForm from '../components/InputForm'
import WeatherCharts from '../components/WeatherCharts'
import WindRoseChart from '../components/WindRoseChart'
import ComfortZoneChart from '../components/ComfortZoneChart'
import SolarPathVisualization from '../components/SolarPathVisualization'
import DesignStrategies from '../components/DesignStrategies'
import CertificationPredictor from '../components/CertificationPredictor'
import MaterialsExplorer from '../components/MaterialsExplorer'
import ReportGenerator from '../components/ReportGenerator'
import AIDesignAssistant from '../components/AIDesignAssistant'
import SkeletonLoader from '../components/SkeletonLoader'
import { fetchGeocode, fetchWeather, analyzeClimate, createMondayTasks } from '../utils/api'

const BUILDING_PARAMS_DEFAULT = {
  gross_floor_area: 1000,
  num_floors: 3,
  window_to_wall_ratio: 0.4,
  orientation: 0,
  has_basement: false,
  target_certification: 'LEED Gold'
}

export default function PlannerDashboard({ 
  analysisData, 
  setAnalysisData,
  weatherData,
  setWeatherData,
  geocodeData,
  setGeocodeData,
  projectData,
  setProjectData,
  onAnalysisComplete
}) {
  const [formData, setFormData] = useState({
    projectName: '',
    location: '',
    buildingType: 'residential'
  })
  const [buildingParams, setBuildingParams] = useState(BUILDING_PARAMS_DEFAULT)
  const [showAdvancedParams, setShowAdvancedParams] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [loadingStep, setLoadingStep] = useState('')
  const [error, setError] = useState(null)
  const [mondayStatus, setMondayStatus] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')
  const [showAssistant, setShowAssistant] = useState(false)

  // Sync form with projectData when viewing from history
  useEffect(() => {
    if (projectData) {
      setFormData({
        projectName: projectData.projectName || '',
        location: projectData.location || '',
        buildingType: projectData.buildingType || 'residential'
      })
    }
  }, [projectData])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    setAnalysisData(null)
    setWeatherData(null)
    setMondayStatus(null)

    try {
      // Step 1: Geocode
      setLoadingStep('Converting location to coordinates...')
      const geo = await fetchGeocode(formData.location)
      setGeocodeData(geo)

      // Step 2: Fetch Weather
      setLoadingStep('Fetching historical climate data (12 months)...')
      const weather = await fetchWeather(geo.lat, geo.lon)
      setWeatherData(weather)

      // Step 3: AI Analysis
      setLoadingStep('AI analyzing climate patterns and generating strategies...')
      const analysis = await analyzeClimate({
        projectName: formData.projectName,
        location: geo.display_name,
        buildingType: formData.buildingType,
        latitude: geo.lat,
        longitude: geo.lon,
        weatherData: weather,
        buildingParams: buildingParams
      })
      setAnalysisData(analysis)

      // Notify parent of complete analysis
      if (onAnalysisComplete) {
        onAnalysisComplete({
          projectName: formData.projectName,
          location: formData.location,
          buildingType: formData.buildingType,
          geocode: geo,
          weather: weather,
          analysis: analysis
        })
      }

    } catch (err) {
      setError(err.message || 'An error occurred during analysis')
    } finally {
      setIsLoading(false)
      setLoadingStep('')
    }
  }

  const handlePushToMonday = async () => {
    if (!analysisData?.project_phases) return

    // Flatten all tasks from all phases
    const allTasks = analysisData.project_phases.flatMap(phase => 
      phase.tasks.map(task => ({
        ...task,
        phase: phase.phase
      }))
    )

    setMondayStatus({ loading: true })
    try {
      const result = await createMondayTasks({
        tasks: allTasks,
        projectName: formData.projectName
      })
      setMondayStatus({ success: true, message: result.message })
    } catch (err) {
      setMondayStatus({ error: err.message })
    }
  }

  const handleNewAnalysis = () => {
    setFormData({ projectName: '', location: '', buildingType: 'residential' })
    setBuildingParams(BUILDING_PARAMS_DEFAULT)
    setAnalysisData(null)
    setWeatherData(null)
    setGeocodeData(null)
    setProjectData(null)
    setError(null)
    setMondayStatus(null)
    setActiveTab('overview')
  }

  // Prepare context for AI assistant
  const assistantContext = {
    project: formData,
    weather: weatherData,
    building: buildingParams,
    analysis: analysisData
  }

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'climate', label: 'Climate Data' },
    { id: 'solar', label: 'Solar Analysis' },
    { id: 'strategies', label: 'Design Strategies' },
    { id: 'certification', label: 'Certification' },
    { id: 'materials', label: 'Materials' },
    { id: 'project', label: 'Project Tasks' }
  ]

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Bio-Climatic Planner</h1>
            <p className="mt-2 text-slate-600">
              AI-powered climate analysis and sustainable design automation
            </p>
          </div>
          {analysisData && (
            <button
              onClick={handleNewAnalysis}
              className="btn-secondary"
            >
              New Analysis
            </button>
          )}
        </div>

        {/* Main Grid */}
        <div className="grid lg:grid-cols-5 gap-8">
          {/* Left Column - Input */}
          <div className="lg:col-span-2">
            <div className="sticky top-8 space-y-4">
              <InputForm 
                formData={formData}
                setFormData={setFormData}
                onSubmit={handleSubmit}
                isLoading={isLoading}
              />

              {/* Advanced Building Parameters */}
              <div className="p-4 bg-white rounded-xl border border-slate-200">
                <button
                  onClick={() => setShowAdvancedParams(!showAdvancedParams)}
                  className="w-full flex items-center justify-between text-left"
                >
                  <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-slate-500" />
                    <span className="text-sm font-medium text-slate-700">Building Parameters</span>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${showAdvancedParams ? 'rotate-180' : ''}`} />
                </button>

                {showAdvancedParams && (
                  <div className="mt-4 space-y-4 animate-fade-in">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-slate-600 mb-1">Floor Area (m2)</label>
                        <input
                          type="number"
                          value={buildingParams.gross_floor_area}
                          onChange={(e) => setBuildingParams({...buildingParams, gross_floor_area: +e.target.value})}
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-600 mb-1">Floors</label>
                        <input
                          type="number"
                          value={buildingParams.num_floors}
                          onChange={(e) => setBuildingParams({...buildingParams, num_floors: +e.target.value})}
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">
                        Window-to-Wall Ratio: {(buildingParams.window_to_wall_ratio * 100).toFixed(0)}%
                      </label>
                      <input
                        type="range"
                        min="0.1"
                        max="0.8"
                        step="0.05"
                        value={buildingParams.window_to_wall_ratio}
                        onChange={(e) => setBuildingParams({...buildingParams, window_to_wall_ratio: +e.target.value})}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">
                        Orientation: {buildingParams.orientation} from North
                      </label>
                      <input
                        type="range"
                        min="0"
                        max="90"
                        step="5"
                        value={buildingParams.orientation}
                        onChange={(e) => setBuildingParams({...buildingParams, orientation: +e.target.value})}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">Target Certification</label>
                      <select
                        value={buildingParams.target_certification}
                        onChange={(e) => setBuildingParams({...buildingParams, target_certification: e.target.value})}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      >
                        <option value="LEED Certified">LEED Certified</option>
                        <option value="LEED Silver">LEED Silver</option>
                        <option value="LEED Gold">LEED Gold</option>
                        <option value="LEED Platinum">LEED Platinum</option>
                        <option value="WELL Silver">WELL Silver</option>
                        <option value="WELL Gold">WELL Gold</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>

              {/* Location Display */}
              {geocodeData && (
                <div className="p-4 bg-white rounded-xl border border-slate-200 animate-fade-in">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-800">Location Found</p>
                      <p className="text-xs text-slate-500 mt-1">{geocodeData.display_name}</p>
                      <p className="text-xs text-slate-400 mt-1">
                        {geocodeData.lat.toFixed(4)}, {geocodeData.lon.toFixed(4)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Climate Zone */}
              {weatherData?.climate_zone && (
                <div className="p-4 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl border border-blue-200">
                  <p className="text-xs text-blue-600 font-medium">ASHRAE Climate Zone</p>
                  <p className="text-lg font-bold text-blue-800">{weatherData.climate_zone}</p>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-blue-600">Heating DD:</span>
                      <span className="ml-1 font-medium text-blue-800">{weatherData.heating_degree_days}</span>
                    </div>
                    <div>
                      <span className="text-blue-600">Cooling DD:</span>
                      <span className="ml-1 font-medium text-blue-800">{weatherData.cooling_degree_days}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* PDF Report Generator */}
              {analysisData && weatherData && (
                <ReportGenerator 
                  projectData={formData}
                  weatherData={weatherData}
                  analysisData={analysisData}
                  geocodeData={geocodeData}
                />
              )}
            </div>
          </div>

          {/* Right Column - Results */}
          <div className="lg:col-span-3 space-y-6">
            {/* Loading State */}
            {isLoading && (
              <div className="space-y-6">
                <div className="p-6 bg-white rounded-xl border border-slate-200 animate-fade-in">
                  <div className="flex items-center gap-4">
                    <Loader2 className="w-6 h-6 text-green-500 animate-spin" />
                    <div>
                      <p className="font-medium text-slate-800">Analyzing...</p>
                      <p className="text-sm text-slate-500">{loadingStep}</p>
                    </div>
                  </div>
                  <div className="mt-4 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-green-400 to-green-500 rounded-full animate-pulse" style={{width: '60%'}} />
                  </div>
                </div>
                <SkeletonLoader />
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="p-6 bg-red-50 rounded-xl border border-red-200 animate-fade-in">
                <div className="flex items-start gap-4">
                  <AlertCircle className="w-6 h-6 text-red-500 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-red-800">Analysis Failed</p>
                    <p className="text-sm text-red-600 mt-1">{error}</p>
                    <button 
                      onClick={() => setError(null)}
                      className="mt-3 text-sm text-red-700 underline"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Results Tabs */}
            {analysisData && !isLoading && (
              <>
                {/* Tab Navigation */}
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                        activeTab === tab.id
                          ? 'bg-green-500 text-white shadow-lg shadow-green-500/30'
                          : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Executive Summary */}
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    {/* Summary Card */}
                    <div className="p-6 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl border border-green-200">
                      <h3 className="text-lg font-bold text-green-900 mb-3">Executive Summary</h3>
                      <p className="text-green-800 leading-relaxed">
                        {analysisData.executive_summary}
                      </p>
                    </div>

                    {/* Climate Analysis Quick Stats */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="p-4 bg-white rounded-xl border border-slate-200 text-center">
                        <p className="text-3xl font-bold text-green-600">
                          {analysisData.climate_analysis?.passive_potential_percent || 55}%
                        </p>
                        <p className="text-xs text-slate-600 mt-1">Passive Potential</p>
                      </div>
                      <div className="p-4 bg-white rounded-xl border border-slate-200 text-center">
                        <p className="text-3xl font-bold text-amber-600">
                          {analysisData.energy_targets?.eui_target_kwh_m2 || 85}
                        </p>
                        <p className="text-xs text-slate-600 mt-1">Target EUI (kWh/m2)</p>
                      </div>
                      <div className="p-4 bg-white rounded-xl border border-slate-200 text-center">
                        <p className="text-3xl font-bold text-purple-600">
                          {analysisData.certification_pathway?.projected_score || 68}
                        </p>
                        <p className="text-xs text-slate-600 mt-1">LEED Score</p>
                      </div>
                      <div className="p-4 bg-white rounded-xl border border-slate-200 text-center">
                        <p className="text-3xl font-bold text-blue-600">
                          {analysisData.cost_benefit_summary?.simple_payback_years || 6.5}yr
                        </p>
                        <p className="text-xs text-slate-600 mt-1">Payback Period</p>
                      </div>
                    </div>

                    {/* Cost Benefit Summary */}
                    <div className="p-6 bg-white rounded-xl border border-slate-200">
                      <h3 className="text-lg font-semibold text-slate-800 mb-4">Cost-Benefit Analysis</h3>
                      <div className="grid md:grid-cols-4 gap-4">
                        <div className="text-center p-3 bg-slate-50 rounded-lg">
                          <p className="text-sm text-slate-600">Additional Capital Cost</p>
                          <p className="text-xl font-bold text-slate-800">
                            +{analysisData.cost_benefit_summary?.additional_capital_cost_percent || 8}%
                          </p>
                        </div>
                        <div className="text-center p-3 bg-green-50 rounded-lg">
                          <p className="text-sm text-green-600">Annual Energy Savings</p>
                          <p className="text-xl font-bold text-green-700">
                            -{analysisData.cost_benefit_summary?.annual_energy_savings_percent || 45}%
                          </p>
                        </div>
                        <div className="text-center p-3 bg-blue-50 rounded-lg">
                          <p className="text-sm text-blue-600">Payback Period</p>
                          <p className="text-xl font-bold text-blue-700">
                            {analysisData.cost_benefit_summary?.simple_payback_years || 6.5} years
                          </p>
                        </div>
                        <div className="text-center p-3 bg-amber-50 rounded-lg">
                          <p className="text-sm text-amber-600">20-Year Savings</p>
                          <p className="text-xl font-bold text-amber-700">
                            ${((analysisData.cost_benefit_summary?.lifecycle_savings_20yr || 850000) / 1000).toFixed(0)}K
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Quick Strategies Preview */}
                    <div className="p-6 bg-white rounded-xl border border-slate-200">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-slate-800">Top Strategies</h3>
                        <button 
                          onClick={() => setActiveTab('strategies')}
                          className="text-sm text-green-600 hover:text-green-700"
                        >
                          View All
                        </button>
                      </div>
                      <div className="space-y-3">
                        {analysisData.design_strategies?.slice(0, 3).map((strategy, idx) => (
                          <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                            <div>
                              <p className="font-medium text-slate-800">{strategy.title}</p>
                              <p className="text-xs text-slate-500">{strategy.category}</p>
                            </div>
                            <span className="text-sm font-semibold text-green-600">
                              -{strategy.energy_impact_percent}% energy
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Climate Data Tab */}
                {activeTab === 'climate' && weatherData && (
                  <div className="space-y-6">
                    <WeatherCharts data={weatherData} />
                    <WindRoseChart 
                      windData={weatherData}
                      dominantDirection={weatherData.dominant_wind_direction}
                    />
                    <ComfortZoneChart weatherData={weatherData} />
                  </div>
                )}

                {/* Solar Analysis Tab */}
                {activeTab === 'solar' && analysisData.sun_paths && (
                  <SolarPathVisualization 
                    sunPaths={analysisData.sun_paths}
                    latitude={geocodeData?.lat}
                    shading={analysisData.design_strategies?.find(s => s.category === 'shading')?.specifications}
                  />
                )}

                {/* Design Strategies Tab */}
                {activeTab === 'strategies' && (
                  <DesignStrategies 
                    strategies={analysisData.design_strategies}
                  />
                )}

                {/* Certification Tab */}
                {activeTab === 'certification' && (
                  <CertificationPredictor 
                    analysisData={analysisData}
                    weatherData={weatherData}
                  />
                )}

                {/* Materials Tab */}
                {activeTab === 'materials' && (
                  <MaterialsExplorer 
                    climateZone={weatherData?.climate_zone}
                  />
                )}

                {/* Project Tasks Tab */}
                {activeTab === 'project' && (
                  <div className="space-y-6">
                    {/* Project Phases */}
                    {analysisData.project_phases?.map((phase, phaseIdx) => (
                      <div key={phaseIdx} className="p-6 bg-white rounded-xl border border-slate-200">
                        <h3 className="text-lg font-semibold text-slate-800 mb-4">{phase.phase}</h3>
                        <div className="space-y-3">
                          {phase.tasks.map((task, taskIdx) => (
                            <div 
                              key={taskIdx}
                              className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                            >
                              <div className="flex items-center gap-3">
                                <div className={`w-2 h-2 rounded-full ${
                                  task.priority === 'high' ? 'bg-red-500' :
                                  task.priority === 'medium' ? 'bg-amber-500' : 'bg-blue-500'
                                }`} />
                                <div>
                                  <p className="text-sm font-medium text-slate-800">{task.name}</p>
                                  <p className="text-xs text-slate-500">
                                    {task.responsible} - {task.duration_days} days
                                  </p>
                                </div>
                              </div>
                              <span className={`text-xs font-medium px-2 py-1 rounded ${
                                task.priority === 'high' ? 'bg-red-100 text-red-700' :
                                task.priority === 'medium' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                              }`}>
                                {task.priority}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}

                    {/* Monday.com Integration */}
                    <div className="p-6 bg-white rounded-xl border border-slate-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-lg font-semibold text-slate-800">Push to Monday.com</h3>
                          <p className="text-sm text-slate-500">
                            Export all tasks to your project management board
                          </p>
                        </div>
                        <button 
                          onClick={handlePushToMonday}
                          disabled={mondayStatus?.loading}
                          className="btn-primary flex items-center gap-2"
                        >
                          {mondayStatus?.loading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : mondayStatus?.success ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : null}
                          {mondayStatus?.success ? 'Tasks Exported' : 'Export Tasks'}
                        </button>
                      </div>

                      {mondayStatus?.success && (
                        <div className="mt-4 p-3 bg-green-50 rounded-lg text-sm text-green-700">
                          {mondayStatus.message}
                        </div>
                      )}

                      {mondayStatus?.error && (
                        <div className="mt-4 p-3 bg-red-50 rounded-lg text-sm text-red-700">
                          {mondayStatus.error}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Empty State */}
            {!isLoading && !analysisData && !error && (
              <div className="p-12 bg-white rounded-xl border-2 border-dashed border-slate-200 text-center">
                <div className="w-16 h-16 mx-auto rounded-full bg-green-100 flex items-center justify-center">
                  <MapPin className="w-8 h-8 text-green-600" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-slate-800">
                  Ready to Analyze
                </h3>
                <p className="mt-2 text-slate-500 max-w-sm mx-auto">
                  Enter your project details and click "Analyze Site" to receive 
                  comprehensive AI-powered sustainable design recommendations.
                </p>
                <div className="mt-6 flex flex-wrap gap-2 justify-center">
                  {['Solar Analysis', 'Wind Patterns', 'LEED Prediction', 'Material Selection'].map((feature) => (
                    <span key={feature} className="px-3 py-1 bg-green-50 text-green-700 rounded-full text-xs">
                      {feature}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* AI Design Assistant */}
      <AIDesignAssistant 
        projectContext={assistantContext}
        isOpen={showAssistant}
        onToggle={() => setShowAssistant(!showAssistant)}
      />
    </div>
  )
}
