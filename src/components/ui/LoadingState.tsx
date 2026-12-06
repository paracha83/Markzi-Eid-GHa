interface LoadingStateProps {
  message?: string;
}

export function LoadingState({ message = 'Maloomat load ho rahi hain...' }: LoadingStateProps) {
  return (
    <div className="flex flex-col gap-gutter-md" aria-busy="true">
      <div className="rounded-lg bg-surface border border-outline p-gutter-lg flex items-center gap-gutter-md">
        <div className="w-6 h-6 rounded-full border-2 border-primary-ink border-t-transparent animate-spin shrink-0" />
        <p className="font-body text-body-md text-on-surface-variant">{message}</p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-gutter-md">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-24 rounded-lg bg-surface border border-outline p-gutter-md animate-pulse">
            <div className="h-3 w-20 bg-surface-variant rounded mb-3" />
            <div className="h-7 w-14 bg-surface-variant rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
