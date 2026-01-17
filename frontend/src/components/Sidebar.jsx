import { Home, BarChart3, History, Settings, Leaf, ExternalLink, GitCompare } from 'lucide-react'

const navItems = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'planner', label: 'Planner', icon: BarChart3 },
  { id: 'compare', label: 'Compare', icon: GitCompare },
  { id: 'history', label: 'History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export default function Sidebar({ currentPage, onNavigate, historyCount = 0 }) {
  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white flex flex-col shadow-2xl z-50">
      {/* Logo */}
      <div className="p-6 border-b border-slate-700/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center shadow-lg shadow-green-500/30">
            <Leaf className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">WAWA</h1>
            <p className="text-xs text-slate-400 font-medium">Bio-Climatic Planner</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = currentPage === item.id
            const showBadge = item.id === 'history' && historyCount > 0
            
            return (
              <li key={item.id}>
                <button
                  onClick={() => onNavigate(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                    isActive 
                      ? 'bg-gradient-to-r from-green-500/20 to-green-600/10 text-green-400 shadow-lg shadow-green-500/10' 
                      : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-green-400' : ''}`} />
                  <span className="font-medium">{item.label}</span>
                  {showBadge && (
                    <span className="ml-auto px-2 py-0.5 text-xs font-medium bg-green-500/20 text-green-400 rounded-full">
                      {historyCount}
                    </span>
                  )}
                  {isActive && !showBadge && (
                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Features Badge */}
      <div className="px-4 pb-2">
        <div className="p-3 rounded-lg bg-gradient-to-r from-purple-900/30 to-purple-800/20 border border-purple-700/30">
          <p className="text-xs font-medium text-purple-300">New Features</p>
          <p className="text-xs text-slate-400 mt-1">
            Compare locations, PDF export, and comfort analysis now available!
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-slate-700/50">
        <div className="p-4 rounded-xl bg-gradient-to-br from-green-900/30 to-slate-800 border border-green-800/30">
          <p className="text-sm font-medium text-green-300">Pro Tip</p>
          <p className="text-xs text-slate-400 mt-1">
            Use specific addresses for more accurate climate analysis.
          </p>
        </div>
        
        <a 
          href="https://github.com" 
          target="_blank" 
          rel="noopener noreferrer"
          className="mt-4 flex items-center gap-2 text-xs text-slate-500 hover:text-slate-300 transition-colors"
        >
          <ExternalLink className="w-3 h-3" />
          Documentation
        </a>
      </div>
    </aside>
  )
}
