export default function Loading() {
  return (
    <main
      className="flex min-h-screen items-center justify-center gap-3"
      role="status"
    >
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />

      <span className="text-sm text-gray-600">
        Loading...
      </span>
    </main>
  );
}