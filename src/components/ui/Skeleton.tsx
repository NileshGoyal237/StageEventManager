export interface SkeletonBlockProps {
  className?: string;
}

export function SkeletonBlock({ className = 'h-6 w-full' }: SkeletonBlockProps) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-md bg-sand-50 ${className}`}
    />
  );
}

export function PageSkeleton() {
  return (
    <div className="max-w-container mx-auto px-5 md:px-10 py-8 flex flex-col gap-6">
      <SkeletonBlock className="h-4 w-32" />
      <SkeletonBlock className="h-12 w-64" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SkeletonBlock className="h-[160px] rounded-lg" />
        <SkeletonBlock className="h-[160px] rounded-lg" />
      </div>
      <SkeletonBlock className="h-20 rounded-lg" />
    </div>
  );
}
