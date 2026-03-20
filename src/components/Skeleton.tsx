export function SkeletonCard({ className = '' }: { className?: string }) {
  return <div className={`skeleton rounded-2xl ${className}`} />;
}

export function SkeletonText({ className = '' }: { className?: string }) {
  return <div className={`skeleton rounded-lg h-4 ${className}`} />;
}

export function SkeletonAvatar({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const s = { sm: 'w-8 h-8', md: 'w-10 h-10', lg: 'w-12 h-12' }[size];
  return <div className={`skeleton rounded-full flex-shrink-0 ${s}`} />;
}

export function SkeletonMetrics() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="bg-[#161616] border border-gray-800 rounded-2xl p-5 flex items-center gap-4">
          <div className="skeleton w-12 h-12 rounded-xl flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <SkeletonText className="w-3/4" />
            <div className="skeleton rounded-lg h-7 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonList({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="bg-[#161616] border border-gray-800 rounded-2xl p-4 flex items-center gap-4">
          <SkeletonAvatar />
          <div className="flex-1 space-y-2">
            <SkeletonText className="w-2/3" />
            <SkeletonText className="w-1/2" />
          </div>
          <SkeletonText className="w-16" />
        </div>
      ))}
    </div>
  );
}
