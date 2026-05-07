// Free OTP Service using Google Apps Script Backend
// This avoids CORS issues and provides a free SMS solution

// Replace with your Google Apps Script Web App URL
// To create: 
// 1. Go to script.google.com -> New Project
// 2. Paste the code from below
// 3. Deploy as Web App

const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyABC123...";

// Demo mode - set to true to test without sending real SMS
const DEMO_MODE = true;

// Store OTPs in memory
const otpStore: Record<string, { otp: string; expires: number }> = {};

// Generate a 6-digit OTP
export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Send OTP via backend
export async function sendOTP(phone: string): Promise<{ success: boolean; message: string }> {
  const otp = generateOTP();
  const phoneNumber = `+91${phone}`;
  
  // Demo mode
  if (DEMO_MODE) {
    otpStore[phoneNumber] = {
      otp,
      expires: Date.now() + 10 * 60 * 1000,
    };
    console.log(`[DEMO] OTP for ${phoneNumber}: ${otp}`);
    alert(`Demo Mode: Your OTP is ${otp}`);
    return {
      success: true,
      message: `OTP: ${otp}`,
    };
  }

  try {
    const response = await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        phone: phone,
        otp: otp,
      }),
    });

    otpStore[phoneNumber] = {
      otp,
      expires: Date.now() + 10 * 60 * 1000,
    };

    return {
      success: true,
      message: "OTP sent successfully!",
    };
  } catch (error) {
    console.error("SMS Error:", error);
    return {
      success: false,
      message: "Failed to send OTP. Please try again.",
    };
  }
}

// Verify OTP
export function verifyOTP(phone: string, enteredOTP: string): { success: boolean; message: string } {
  const phoneNumber = `+91${phone}`;
  const stored = otpStore[phoneNumber];

  if (!stored) {
    return {
      success: false,
      message: "No OTP found. Please request a new OTP.",
    };
  }

  if (Date.now() > stored.expires) {
    delete otpStore[phoneNumber];
    return {
      success: false,
      message: "OTP expired. Please request a new OTP.",
    };
  }

  if (stored.otp === enteredOTP) {
    delete otpStore[phoneNumber];
    return {
      success: true,
      message: "OTP verified successfully!",
    };
  }

  return {
    success: false,
    message: "Invalid OTP. Please check and try again.",
  };
}

/*
// GOOGLE APPS SCRIPT CODE - Deploy this separately
// Go to https://script.google.com and create a new project
// Paste this code and deploy as Web App

function doPost(e) {
  const data = JSON.parse(e.postData.contents);
  const phone = data.phone;
  const otp = data.otp;
  
  const message = `Your Propz Realty verification code is: ${otp}. Valid for 10 minutes.`;
  
  // Using Fast2SMS (replace with your API)
  const apiKey = "YOUR_FAST2SMS_API_KEY";
  
  const url = `https://www.fast2sms.com/dev/sms?authorization=${apiKey}&sender_id=FSTSMS&message=${encodeURIComponent(message)}&language=english&route=p&numbers=${phone}`;
  
  const response = UrlFetchApp.fetch(url, { method: "GET" });
  
  return ContentService.createTextOutput(JSON.stringify({ success: true })).setMimeType(ContentService.MimeType.JSON);
}
*/

