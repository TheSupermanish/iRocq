"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
      <div className="text-center">
        <h1 className="text-3xl font-bold mb-4">Something went wrong</h1>
        <p className="text-text-muted mb-6">
          {error.message || "An unexpected error occurred."}
        </p>
        <button onClick={reset} className="primary">
          Try Again
        </button>
      </div>
    </div>
  );
}
