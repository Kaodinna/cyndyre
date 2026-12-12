// The backend explains failures in `response.data.message`, which is a string
// or, for validation errors, an array of strings. Axios's own `error.message`
// is only "Request failed with status code 400", so prefer the server's text.
export const apiErrorMessage = (error: unknown, fallback: string): string => {
  const err = error as {
    response?: { data?: { message?: unknown } };
    message?: unknown;
  };
  const serverMessage = err?.response?.data?.message;
  if (Array.isArray(serverMessage) && serverMessage.length) {
    return serverMessage.map(String).join("\n");
  }
  if (typeof serverMessage === "string" && serverMessage.trim()) {
    return serverMessage;
  }
  if (!err?.response && typeof err?.message === "string" && err.message) {
    // No response at all: a network problem, which axios describes well.
    return err.message === "Network Error"
      ? "No internet connection. Please check your network and try again."
      : err.message;
  }
  return fallback;
};
