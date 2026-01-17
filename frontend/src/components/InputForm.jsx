import { Search, Loader2 } from 'lucide-react'

const buildingTypes = [
  { value: 'residential', label: 'Residential' },
  { value: 'office', label: 'Office Building' },
  { value: 'public', label: 'Public / Institutional' },
  { value: 'commercial', label: 'Commercial / Retail' },
  { value: 'industrial', label: 'Industrial' },
  { value: 'mixed', label: 'Mixed Use' },
]

export default function InputForm({ formData, setFormData, onSubmit, isLoading }) {
  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const isValid = formData.projectName && formData.location && formData.buildingType

  return (
    <form onSubmit={onSubmit} className="p-6 bg-white rounded-2xl border border-slate-200 shadow-sm">
      <h2 className="text-xl font-bold text-slate-900 mb-6">Project Details</h2>
      
      <div className="space-y-5">
        {/* Project Name */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Project Name
          </label>
          <input
            type="text"
            name="projectName"
            value={formData.projectName}
            onChange={handleChange}
            placeholder="e.g., Green Tower Phase II"
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all text-slate-800 placeholder:text-slate-400"
          />
        </div>

        {/* Location */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Location
          </label>
          <div className="relative">
            <input
              type="text"
              name="location"
              value={formData.location}
              onChange={handleChange}
              placeholder="e.g., Tel Aviv, Israel"
              className="w-full px-4 py-3 pr-10 rounded-xl border border-slate-200 focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all text-slate-800 placeholder:text-slate-400"
            />
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Enter an address, city, or landmark for accurate climate data.
          </p>
        </div>

        {/* Building Type */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Building Type
          </label>
          <div className="grid grid-cols-2 gap-2">
            {buildingTypes.map((type) => (
              <button
                key={type.value}
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, buildingType: type.value }))}
                className={`px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  formData.buildingType === type.value
                    ? 'bg-green-500 text-white shadow-lg shadow-green-500/30'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {type.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={!isValid || isLoading}
        className={`w-full mt-6 py-4 rounded-xl font-semibold text-white transition-all flex items-center justify-center gap-2 ${
          isValid && !isLoading
            ? 'bg-gradient-to-r from-green-600 to-green-500 hover:from-green-700 hover:to-green-600 shadow-lg shadow-green-500/30'
            : 'bg-slate-300 cursor-not-allowed'
        }`}
      >
        {isLoading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Analyzing...
          </>
        ) : (
          <>
            <Search className="w-5 h-5" />
            Analyze Site
          </>
        )}
      </button>
    </form>
  )
}
