import { LoaderCircle } from "lucide-react";

export default function Loading({
  message = "Loading...",
  fullScreen = false,
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 py-10 ${
        fullScreen ? "min-h-screen" : "min-h-[180px]"
      }`}
    >
      <LoaderCircle
        className="h-8 w-8 animate-spin text-blue-600"
        aria-hidden="true"
      />

      <p className="text-sm font-medium text-gray-600">{message}</p>
    </div>
  );
}
