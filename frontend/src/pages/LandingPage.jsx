import { ArrowRight, Sun, Wind, Droplets, Building2, Leaf, Sparkles } from 'lucide-react'

export default function LandingPage({ onStartPlanning }) {
  const features = [
    {
      icon: Sun,
      title: 'Solar Analysis',
      description: 'Optimize building orientation based on solar radiation patterns.',
      color: 'from-amber-400 to-orange-500'
    },
    {
      icon: Wind,
      title: 'Wind Patterns',
      description: 'Design natural ventilation using prevailing wind data.',
      color: 'from-sky-400 to-blue-500'
    },
    {
      icon: Droplets,
      title: 'Climate Response',
      description: 'Adapt designs to local temperature and humidity conditions.',
      color: 'from-cyan-400 to-teal-500'
    },
    {
      icon: Building2,
      title: 'Project Management',
      description: 'Automatically generate tasks and sync with Monday.com.',
      color: 'from-purple-400 to-violet-500'
    }
  ]

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-20 left-20 w-72 h-72 bg-green-300 rounded-full blur-3xl" />
          <div className="absolute top-40 right-32 w-96 h-96 bg-sky-200 rounded-full blur-3xl" />
          <div className="absolute bottom-20 left-1/3 w-80 h-80 bg-amber-200 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-6xl mx-auto px-8 py-20">
          <div className="text-center">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-100 text-green-700 text-sm font-medium mb-8 border border-green-200">
              <Sparkles className="w-4 h-4" />
              AI-Powered Climate Analysis
            </div>

            {/* Main Heading */}
            <h1 className="text-5xl md:text-6xl font-extrabold text-slate-900 leading-tight">
              Design Buildings That
              <span className="block mt-2 gradient-text">Breathe With Nature</span>
            </h1>

            <p className="mt-6 text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
              WAWA Bio-Climatic Planner uses AI to analyze your construction site's climate 
              and generate sustainable design strategies automatically.
            </p>

            {/* CTA Buttons */}
            <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
              <button 
                onClick={onStartPlanning}
                className="btn-primary inline-flex items-center gap-2 text-lg px-8 py-4"
              >
                Start Planning
                <ArrowRight className="w-5 h-5" />
              </button>
              <button className="btn-secondary inline-flex items-center gap-2 text-lg px-8 py-4">
                Watch Demo
              </button>
            </div>
          </div>

          {/* Stats */}
          <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { value: '40%', label: 'Energy Reduction' },
              { value: '150+', label: 'Climate Variables' },
              { value: '24/7', label: 'Analysis Available' },
              { value: '100%', label: 'AI Powered' }
            ].map((stat, index) => (
              <div 
                key={stat.label} 
                className="text-center animate-fade-in"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="text-3xl md:text-4xl font-bold gradient-text">{stat.value}</div>
                <div className="mt-1 text-sm text-slate-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-8">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900">
              Intelligent Climate Analysis
            </h2>
            <p className="mt-4 text-lg text-slate-600">
              Our AI analyzes multiple climate factors to provide actionable recommendations.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => {
              const Icon = feature.icon
              return (
                <div 
                  key={feature.title}
                  className="group p-6 bg-white rounded-2xl border border-slate-200 card-hover animate-fade-in"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900">{feature.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{feature.description}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-8 bg-white/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900">
              How It Works
            </h2>
            <p className="mt-4 text-lg text-slate-600">
              Three simple steps to sustainable design recommendations.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: '01', title: 'Enter Location', description: 'Input your project name, location, and building type.' },
              { step: '02', title: 'AI Analysis', description: 'Our AI fetches climate data and analyzes optimal strategies.' },
              { step: '03', title: 'Get Results', description: 'Receive detailed recommendations and push tasks to Monday.com.' }
            ].map((item, index) => (
              <div 
                key={item.step}
                className="relative p-8 animate-fade-in"
                style={{ animationDelay: `${index * 150}ms` }}
              >
                <div className="absolute top-0 left-8 text-7xl font-extrabold text-green-100">
                  {item.step}
                </div>
                <div className="relative pt-12">
                  <h3 className="text-xl font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-2 text-slate-600">{item.description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 text-center">
            <button 
              onClick={onStartPlanning}
              className="btn-primary inline-flex items-center gap-2 text-lg px-8 py-4"
            >
              <Leaf className="w-5 h-5" />
              Get Started Now
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-8 border-t border-slate-200">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center">
              <Leaf className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-slate-800">WAWA Bio-Climatic Planner</span>
          </div>
          <p className="text-sm text-slate-500">
            Built with AI for sustainable architecture.
          </p>
        </div>
      </footer>
    </div>
  )
}
