// OTP Service - Uses in-memory storage for demo/testing
// For production, integrate with any SMS provider

const DEMO_MODE = true; // Set to false to use real SMS

const otpStore: Record<string, { otp: string; expires: number }> = {};

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function sendOTP(phone: string): Promise<{ success: boolean; message: string }> {
  const otp = generateOTP();
  const phoneNumber = `+91${phone}`;
  
  if (DEMO_MODE) {
    otpStore[phoneNumber] = {
      otp,
      expires: Date.now() + 10 * 60 * 1000,
    };
    console.log(`[DEMO] OTP for ${phoneNumber}: ${otp}`);
    return {
      success: true,
      message: `Demo Mode - OTP: ${otp}`,
    };
  }

  // Try sending via Fast2SMS
  try {
    const apiKey = "2fNEX1HSOgs63BKMvbalzdVpUhPcqieZoQY7ILAxjD0J5wRrT9gKpSZm5Lz19dJjPXOW7C2tAyonQfDV";
    const message = `Your Propz Realty verification code is: ${otp}. Valid for 10 minutes.`;
    
    const formData = new URLSearchParams();
    formData.append("authorization", apiKey);
    formData.append("sender_id", "FSTSMS");
    formData.append("message", message);
    formData.append("language", "english");
    formData.append("route", "p");
    formData.append("numbers", phone);

    const response = await fetch("https://www.fast2sms.com/dev/smsV2", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData.toString(),
    });

    const data = await response.json();

    if (data.return === true) {
      otpStore[phoneNumber] = {
        otp,
        expires: Date.now() + 10 * 60 * 1000,
      };
      return { success: true, message: "OTP sent successfully!" };
    } else {
      console.error("Fast2SMS Error:", data);
      return { success: false, message: data.message || "Failed to send OTP" };
    }
  } catch (error) {
    console.error("SMS Error:", error);
    return { success: false, message: "Failed to send OTP. Try demo mode." };
  }
}

export function verifyOTP(phone: string, enteredOTP: string): { success: boolean; message: string } {
  const phoneNumber = `+91${phone}`;
  const stored = otpStore[phoneNumber];

  if (!stored) {
    return { success: false, message: "No OTP found. Please request a new OTP." };
  }

  if (Date.now() > stored.expires) {
    delete otpStore[phoneNumber];
    return { success: false, message: "OTP expired. Please request a new OTP." };
  }

  if (stored.otp === enteredOTP) {
    delete otpStore[phoneNumber];
    return { success: true, message: "OTP verified successfully!" };
  }

  return { success: false, message: "Invalid OTP. Please check and try again." };
}

