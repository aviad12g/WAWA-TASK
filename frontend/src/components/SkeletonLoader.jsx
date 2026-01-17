export default function SkeletonLoader() {
  return (
    <div className="space-y-6">
      {/* Stats Skeleton */}
      <div className="grid grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="p-4 bg-white rounded-xl border border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg skeleton" />
              <div className="flex-1">
                <div className="h-3 w-16 skeleton rounded mb-2" />
                <div className="h-5 w-20 skeleton rounded" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Chart Skeleton */}
      <div className="p-6 bg-white rounded-xl border border-slate-200">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-5 h-5 skeleton rounded" />
          <div className="h-5 w-40 skeleton rounded" />
        </div>
        <div className="h-64 skeleton rounded-lg" />
      </div>

      {/* Analysis Skeleton */}
      <div className="p-6 bg-white rounded-xl border border-slate-200">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl skeleton" />
          <div className="flex-1">
            <div className="h-5 w-48 skeleton rounded mb-3" />
            <div className="h-4 w-full skeleton rounded mb-2" />
            <div className="h-4 w-3/4 skeleton rounded" />
          </div>
        </div>
      </div>

      {/* Recommendations Skeleton */}
      <div className="p-6 bg-white rounded-xl border border-slate-200">
        <div className="h-6 w-48 skeleton rounded mb-4" />
        <div className="grid gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="p-5 rounded-xl border border-slate-100">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg skeleton" />
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <div className="h-5 w-48 skeleton rounded" />
                    <div className="h-6 w-20 skeleton rounded-full" />
                  </div>
                  <div className="h-4 w-full skeleton rounded mb-2" />
                  <div className="h-4 w-2/3 skeleton rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
