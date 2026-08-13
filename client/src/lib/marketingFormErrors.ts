/**
 * User-facing copy when "Continue" fails in marketing flows (WhatsApp gate, WhyPropz CTA, etc.).
 * With OTP bypass, the first step saves the lead — not "request OTP".
 */
export function formatMarketingContinueError(error: unknown, bypassOtp: boolean): string {
  if (error instanceof Error && error.message) {
    const m = error.message.trim();
    if (!m) {
      return bypassOtp
        ? "Could not save your details. Please try again."
        : "Unable to request OTP. Please try again.";
    }
    if (m === "Network Error") {
      return bypassOtp
        ? "Could not reach the API. Start the backend (cd server && npm start), keep the dev site on the same host as Vite (so /api is proxied), then try again."
        : "Could not reach the API. Check that the server is running and try again.";
    }
    if (m === "Server Error" || m === "Internal server error" || m === "Something went wrong. Please try again.") {
      return bypassOtp
        ? "Saving the lead failed on the server. Restart the API (cd server && npm start) so the latest code is loaded, confirm MongoDB is running, then try again."
        : m;
    }
    return m;
  }
  return bypassOtp
    ? "Could not save your details. Please try again."
    : "Unable to request OTP. Please try again.";
}
