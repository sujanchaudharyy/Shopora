import { Link } from "react-router-dom";

export default function EmptyState({
  title = "Nothing here yet",
  message = "There is no data to display right now.",
  actionLabel,
  actionTo,
}) {
  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-10 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 text-3xl">
        📦
      </div>

      <h2 className="text-xl font-semibold text-gray-900">{title}</h2>

      <p className="mt-2 max-w-md text-sm leading-6 text-gray-500">{message}</p>

      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="mt-6 inline-flex items-center justify-center rounded-lg bg-black px-5 py-3 text-sm font-medium text-white transition hover:bg-gray-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
