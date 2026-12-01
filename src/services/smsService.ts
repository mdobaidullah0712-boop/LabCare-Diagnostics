import { DispatchedSms, SmsGatewaySettings } from '../types';

/**
 * Generate a genuine random 6-digit OTP code using crypto
 */
export function generateCryptographicOtp(length = 6): string {
  if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
    const array = new Uint32Array(1);
    window.crypto.getRandomValues(array);
    const val = 100000 + (array[0] % 900000);
    return val.toString();
  }
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export interface SendSmsParams {
  recipientMobile: string;
  patientName: string;
  patientRef: string;
  otpCode: string;
  gatewaySettings: SmsGatewaySettings;
  labName?: string;
}

/**
 * Dispatches an authentic OTP SMS via backend `/api/send-sms` proxy.
 * Routes through real telecom gateways (Fast2SMS for India, Twilio worldwide, or Webhooks).
 */
export async function dispatchOtpSms({
  recipientMobile,
  patientName,
  patientRef,
  otpCode,
  gatewaySettings,
  labName = 'LabCare Diagnostics'
}: SendSmsParams): Promise<DispatchedSms> {
  const messageId = `SMS-${Date.now().toString().slice(-6)}`;
  const cleanMobile = recipientMobile.replace(/\D/g, '');
  const messageBody = `Your ${labName} verification code is ${otpCode}. Valid for 5 minutes. Do not share this OTP with anyone for medical privacy. Ref: ${patientRef}`;
  const timestamp = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

  let status: 'DELIVERED' | 'SENT' | 'FAILED' | 'SIMULATED' = 'SIMULATED';
  let deliveryResponse = 'Local test record. Configure Fast2SMS or Twilio API key in Admin Settings to dispatch real SMS to physical mobile phones.';

  try {
    const response = await fetch('/api/send-sms', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        to: cleanMobile,
        otp: otpCode,
        patientName,
        patientRef,
        provider: gatewaySettings.provider,
        apiKey: gatewaySettings.apiKey,
        apiSecret: gatewaySettings.apiSecret,
        senderId: gatewaySettings.senderId,
        twilioPhone: gatewaySettings.twilioPhone,
        webhookUrl: gatewaySettings.webhookUrl,
        labName
      })
    });

    if (response.ok) {
      const result = await response.json();
      if (result.success) {
        status = 'DELIVERED';
        deliveryResponse = result.message || 'SMS transmitted successfully via telecom gateway.';
      } else {
        status = result.status === 'NO_API_KEY' ? 'SIMULATED' : 'FAILED';
        deliveryResponse = result.message || 'Gateway rejected payload.';
      }
    } else {
      status = 'FAILED';
      deliveryResponse = `HTTP Error from SMS Backend: ${response.status} ${response.statusText}`;
    }
  } catch (err: any) {
    status = 'FAILED';
    deliveryResponse = `SMS Dispatch Error: ${err?.message || 'Could not reach server SMS dispatcher'}`;
  }

  return {
    id: messageId,
    recipientMobile: cleanMobile,
    patientName,
    patientRef,
    messageType: 'OTP_VERIFICATION',
    otpCode,
    messageBody,
    status,
    gatewayProvider: gatewaySettings.provider,
    sentAt: timestamp,
    expiresAt,
    deliveryResponse
  };
}

/**
 * Sends a direct custom SMS (e.g. Test SMS from Admin Settings or manual message)
 */
export async function sendDirectSms({
  recipientMobile,
  customMessage,
  gatewaySettings,
  labName = 'LabCare Diagnostics'
}: {
  recipientMobile: string;
  customMessage: string;
  gatewaySettings: SmsGatewaySettings;
  labName?: string;
}): Promise<{ success: boolean; status: string; message: string; record: DispatchedSms }> {
  const messageId = `SMS-${Date.now().toString().slice(-6)}`;
  const cleanMobile = recipientMobile.replace(/\D/g, '');
  const timestamp = new Date().toISOString();

  let success = false;
  let status: 'DELIVERED' | 'SENT' | 'FAILED' | 'SIMULATED' = 'SIMULATED';
  let message = '';

  try {
    const response = await fetch('/api/send-sms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: cleanMobile,
        customMessage,
        provider: gatewaySettings.provider,
        apiKey: gatewaySettings.apiKey,
        apiSecret: gatewaySettings.apiSecret,
        senderId: gatewaySettings.senderId,
        twilioPhone: gatewaySettings.twilioPhone,
        webhookUrl: gatewaySettings.webhookUrl,
        labName
      })
    });

    const result = await response.json();
    success = result.success;
    status = result.success ? 'DELIVERED' : (result.status === 'NO_API_KEY' ? 'SIMULATED' : 'FAILED');
    message = result.message;
  } catch (err: any) {
    status = 'FAILED';
    message = `Server communication error: ${err.message}`;
  }

  const record: DispatchedSms = {
    id: messageId,
    recipientMobile: cleanMobile,
    patientName: 'Admin Direct Dispatch',
    patientRef: 'MANUAL',
    messageType: 'REPORT_READY',
    messageBody: customMessage,
    status,
    gatewayProvider: gatewaySettings.provider,
    sentAt: timestamp,
    deliveryResponse: message
  };

  return { success, status, message, record };
}
