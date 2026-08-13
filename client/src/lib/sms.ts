/**
 * Legacy client OTP helpers — deprecated.
 * OTP is handled server-side via Firebase + /api/otp routes. Do not add SMS API keys here.
 */

export async function sendOTP(_phone: string): Promise<{ success: boolean; message: string }> {
  return {
    success: false,
    message: "Use the login page OTP flow — client-side SMS is disabled.",
  };
}

export function verifyOTP(_phone: string, _enteredOTP: string): { success: boolean; message: string } {
  return {
    success: false,
    message: "Use the login page OTP flow — client-side SMS is disabled.",
  };
}
