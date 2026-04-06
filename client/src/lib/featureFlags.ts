/**
 * When `VITE_ALLOW_OTP_BYPASS=true`, some marketing flows may skip OTP (not recommended).
 * Default: OTP / verification required unless explicitly bypassed.
 */
export function isOtpBypassEnabled(): boolean {
  return import.meta.env.VITE_ALLOW_OTP_BYPASS === "true";
}
