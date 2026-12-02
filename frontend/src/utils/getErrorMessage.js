export default function getErrorMessage(
  error,
  fallback = "Something went wrong. Please try again.",
) {
  if (!error) return fallback;

  if (!error.response) {
    return "Unable to connect to the server. Check your internet connection and try again.";
  }

  const status = error.response.status;
  const message = error.response.data?.message;

  if (status === 401) {
    return message || "Your session has expired. Please sign in again.";
  }

  if (status === 403) {
    return message || "You do not have permission to perform this action.";
  }

  if (status === 404) {
    return message || "The requested resource could not be found.";
  }

  if (status >= 500) {
    return "The server encountered a problem. Please try again later.";
  }

  return message || fallback;
}
