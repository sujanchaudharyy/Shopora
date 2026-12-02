export default function ErrorMessage({
  message = "Something went wrong. Please try again.",
  onRetry,
}) {
  return (
    <div
      role="alert"
      className="mx-auto my-4 max-w-2xl rounded-lg border border-red-200 bg-red-50 p-4 text-red-700"
    >
      <p className="font-semibold">Unable to complete your request</p>

      <p className="mt-1 text-sm">{message}</p>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
        >
          Try again
        </button>
      )}
    </div>
  );
}
