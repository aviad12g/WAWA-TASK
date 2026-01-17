import { useState } from 'react'
import Sidebar from './components/Sidebar'
import LandingPage from './pages/LandingPage'
import PlannerDashboard from './pages/PlannerDashboard'
import HistoryPage from './pages/HistoryPage'
import ComparePage from './pages/ComparePage'
import { useAnalysisHistory } from './hooks/useAnalysisHistory'

function App() {
  const [currentPage, setCurrentPage] = useState('home')
  const [analysisData, setAnalysisData] = useState(null)
  const [weatherData, setWeatherData] = useState(null)
  const [geocodeData, setGeocodeData] = useState(null)
  const [projectData, setProjectData] = useState(null)

  const { history, saveAnalysis, deleteAnalysis, clearHistory } = useAnalysisHistory()

  const handleStartPlanning = () => {
    setCurrentPage('planner')
  }

  const handleNavigate = (page) => {
    setCurrentPage(page)
    if (page === 'home') {
      // Don't clear data when going home, allow returning to results
    }
  }

  const handleAnalysisComplete = (data) => {
    setAnalysisData(data.analysis)
    setWeatherData(data.weather)
    setGeocodeData(data.geocode)
    setProjectData({
      projectName: data.projectName,
      location: data.location,
      buildingType: data.buildingType
    })

    // Save to history
    saveAnalysis({
      projectName: data.projectName,
      location: data.location,
      buildingType: data.buildingType,
      geocode: data.geocode,
      weather: data.weather,
      analysis: data.analysis
    })
  }

  const handleViewHistoryItem = (item) => {
    setAnalysisData(item.analysis)
    setWeatherData(item.weather)
    setGeocodeData(item.geocode)
    setProjectData({
      projectName: item.projectName,
      location: item.location,
      buildingType: item.buildingType
    })
    setCurrentPage('planner')
  }

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-50 via-green-50/30 to-sky-50/20">
      <Sidebar 
        currentPage={currentPage} 
        onNavigate={handleNavigate}
        historyCount={history.length}
      />
      
      <main className="flex-1 ml-64">
        {currentPage === 'home' && (
          <LandingPage onStartPlanning={handleStartPlanning} />
        )}
        
        {currentPage === 'planner' && (
          <PlannerDashboard 
            analysisData={analysisData}
            setAnalysisData={setAnalysisData}
            weatherData={weatherData}
            setWeatherData={setWeatherData}
            geocodeData={geocodeData}
            setGeocodeData={setGeocodeData}
            projectData={projectData}
            setProjectData={setProjectData}
            onAnalysisComplete={handleAnalysisComplete}
          />
        )}
        
        {currentPage === 'history' && (
          <HistoryPage 
            history={history}
            onViewAnalysis={handleViewHistoryItem}
            onDeleteAnalysis={deleteAnalysis}
            onClearHistory={clearHistory}
            onStartNew={() => setCurrentPage('planner')}
          />
        )}

        {currentPage === 'compare' && (
          <ComparePage />
        )}
        
        {currentPage === 'settings' && (
          <div className="p-8">
            <h1 className="text-3xl font-bold text-slate-800">Settings</h1>
            <div className="mt-8 max-w-2xl space-y-6">
              <div className="p-6 bg-white rounded-xl border border-slate-200">
                <h2 className="text-lg font-semibold text-slate-800">API Configuration</h2>
                <p className="text-sm text-slate-500 mt-1">Configure your API keys for full functionality.</p>
                <div className="mt-4 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700">OpenAI API Key</label>
                    <input 
                      type="password" 
                      placeholder="sk-..." 
                      className="mt-1 w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                    <p className="mt-1 text-xs text-slate-500">Used for AI-powered climate analysis</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Monday.com API Key</label>
                    <input 
                      type="password" 
                      placeholder="Enter your Monday.com API key" 
                      className="mt-1 w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                    <p className="mt-1 text-xs text-slate-500">For pushing tasks to your project board</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Monday.com Board ID</label>
                    <input 
                      type="text" 
                      placeholder="Enter your board ID" 
                      className="mt-1 w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                  <button className="btn-primary">Save Settings</button>
                </div>
              </div>

              <div className="p-6 bg-white rounded-xl border border-slate-200">
                <h2 className="text-lg font-semibold text-slate-800">Data Management</h2>
                <p className="text-sm text-slate-500 mt-1">Manage your saved analyses and preferences.</p>
                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div>
                      <p className="font-medium text-slate-700">Saved Analyses</p>
                      <p className="text-sm text-slate-500">{history.length} analyses stored locally</p>
                    </div>
                    <button 
                      onClick={clearHistory}
                      className="px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      Clear All
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-6 bg-white rounded-xl border border-slate-200">
                <h2 className="text-lg font-semibold text-slate-800">About</h2>
                <div className="mt-4 space-y-2 text-sm text-slate-600">
                  <p><strong>WAWA Bio-Climatic Planner</strong> v1.0.0</p>
                  <p>AI-powered climate analysis for sustainable building design.</p>
                  <p className="text-slate-400">Built with React, FastAPI, and OpenAI</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default App
