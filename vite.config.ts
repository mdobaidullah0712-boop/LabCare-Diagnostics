import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Node.js Server SMS Gateway Plugin
 * Handles real SMS delivery via Fast2SMS, Twilio, MSG91, and Webhooks
 * directly from the Node backend to bypass all browser CORS restrictions.
 */
function smsGatewayPlugin(): Plugin {
  return {
    name: 'sms-gateway-backend-plugin',
    configureServer(server) {
      server.middlewares.use('/api/send-sms', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        let body = '';
        let totalBytes = 0;
        const MAX_BODY_BYTES = 64 * 1024;
        let payloadTooLarge = false;

        req.on('data', chunk => {
          if (payloadTooLarge) return;
          totalBytes += Buffer.byteLength(chunk);
          if (totalBytes > MAX_BODY_BYTES) {
            payloadTooLarge = true;
            res.statusCode = 413;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ success: false, error: 'Payload too large (max 64KB).' }));
            req.destroy();
            return;
          }
          body += chunk;
        });
        req.on('end', async () => {
          if (payloadTooLarge) return;
          res.setHeader('Content-Type', 'application/json');
          try {
            const data = JSON.parse(body || '{}');
            const { 
              to, 
              otp, 
              patientName = 'Valued Patient', 
              patientRef = 'GC-2026', 
              provider = 'FAST2SMS', 
              apiKey, 
              apiSecret, 
              senderId = 'LABCR', 
              twilioPhone, 
              webhookUrl,
              customMessage,
              labName = 'LabCare Diagnostics'
            } = data;

            const cleanTo = String(to || '').replace(/\D/g, '');
            const messageText = String(
              customMessage ||
                `Your ${labName} verification code is ${otp}. Valid for 5 minutes. Do not share this OTP with anyone for medical privacy. Ref: ${patientRef}`
            ).trim();

            if (cleanTo.length < 10 || cleanTo.length > 15) {
              res.statusCode = 400;
              res.end(JSON.stringify({ success: false, error: 'Invalid recipient phone number.' }));
              return;
            }
            if (!messageText || messageText.length > 1600) {
              res.statusCode = 400;
              res.end(JSON.stringify({ success: false, error: 'SMS message body is missing or exceeds 1600 characters.' }));
              return;
            }

            // Check if API key is provided
            if (!apiKey && provider !== 'CUSTOM_WEBHOOK') {
              res.statusCode = 200;
              res.end(JSON.stringify({
                success: false,
                status: 'NO_API_KEY',
                message: `SMS Gateway API Key is not configured for provider ${provider}. To deliver real SMS to physical mobile handsets, please enter your ${provider === 'TWILIO' ? 'Twilio Account SID & Auth Token' : 'Fast2SMS API Key'} in Admin Settings.`
              }));
              return;
            }

            // 1. FAST2SMS (India DLT & Quick OTP Route)
            if (provider === 'FAST2SMS') {
              try {
                // If custom message or manual SMS, try route 'q', else route 'otp'
                const payload = customMessage ? {
                  route: 'q',
                  message: customMessage,
                  language: 'english',
                  flash: 0,
                  numbers: cleanTo
                } : {
                  route: 'otp',
                  variables_values: otp || '123456',
                  numbers: cleanTo
                };

                const response = await fetch('https://www.fast2sms.com/dev/bulkV2', {
                  method: 'POST',
                  headers: {
                    'authorization': apiKey,
                    'Content-Type': 'application/json'
                  },
                  body: JSON.stringify(payload)
                });

                const result = await response.json();
                if (response.ok && result.return) {
                  res.statusCode = 200;
                  res.end(JSON.stringify({
                    success: true,
                    status: 'DELIVERED',
                    requestId: result.request_id || 'OK',
                    message: `Real SMS successfully transmitted to +91 ${cleanTo} via Fast2SMS network. Request ID: ${result.request_id || 'OK'}`
                  }));
                } else {
                  let errorExplanation = result.message || 'Dispatch rejected by Fast2SMS';
                  if (result.status_code === 996) {
                    errorExplanation = 'Fast2SMS: Before using OTP Message API, visit fast2sms.com -> "OTP Message" menu and complete website verification (add your lab domain or gcpathology.in).';
                  } else if (result.status_code === 999) {
                    errorExplanation = 'Fast2SMS: Please complete one initial transaction of ₹100 INR on fast2sms.com to activate API route under TRAI anti-spam rules.';
                  }

                  res.statusCode = 200;
                  res.end(JSON.stringify({
                    success: false,
                    status: 'FAILED',
                    statusCode: result.status_code,
                    message: errorExplanation
                  }));
                }
              } catch (err: any) {
                res.statusCode = 200;
                res.end(JSON.stringify({
                  success: false,
                  status: 'GATEWAY_ERROR',
                  message: `Network error connecting to Fast2SMS: ${err.message}`
                }));
              }
              return;
            }

            // 2. TWILIO (Worldwide SMS - India, Bangladesh, USA, UK, etc.)
            if (provider === 'TWILIO') {
              try {
                const accountSid = apiKey;
                const authToken = apiSecret;
                const fromPhone = twilioPhone;

                if (!accountSid || !authToken || !fromPhone) {
                  res.statusCode = 200;
                  res.end(JSON.stringify({
                    success: false,
                    status: 'CONFIG_INCOMPLETE',
                    message: 'Twilio requires Account SID, Auth Token, and a verified Twilio Phone Number.'
                  }));
                  return;
                }

                // Format E.164 phone number
                let formattedTo = to.trim();
                if (!formattedTo.startsWith('+')) {
                  if (formattedTo.length === 10) {
                    formattedTo = '+91' + formattedTo;
                  } else if (formattedTo.length === 11 && formattedTo.startsWith('0')) {
                    formattedTo = '+880' + formattedTo.slice(1);
                  } else {
                    formattedTo = '+' + formattedTo;
                  }
                }

                const basicAuth = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
                const params = new URLSearchParams();
                params.append('To', formattedTo);
                params.append('From', fromPhone);
                params.append('Body', messageText);

                const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
                  method: 'POST',
                  headers: {
                    'Authorization': `Basic ${basicAuth}`,
                    'Content-Type': 'application/x-www-form-urlencoded'
                  },
                  body: params.toString()
                });

                const result = await response.json();
                if (response.ok && result.sid) {
                  res.statusCode = 200;
                  res.end(JSON.stringify({
                    success: true,
                    status: 'DELIVERED',
                    requestId: result.sid,
                    message: `Real SMS transmitted to ${formattedTo} via Twilio network. Message SID: ${result.sid}`
                  }));
                } else {
                  res.statusCode = 200;
                  res.end(JSON.stringify({
                    success: false,
                    status: 'FAILED',
                    message: `Twilio Error: ${result.message || result.error_message || 'Dispatch rejected by Twilio.'}`
                  }));
                }
              } catch (err: any) {
                res.statusCode = 200;
                res.end(JSON.stringify({
                  success: false,
                  status: 'GATEWAY_ERROR',
                  message: `Network error connecting to Twilio: ${err.message}`
                }));
              }
              return;
            }

            // 3. CUSTOM WEBHOOK / WHATSAPP GATEWAY
            if (provider === 'CUSTOM_WEBHOOK' && webhookUrl) {
              try {
                const parsedWebhook = new URL(String(webhookUrl));
                const host = parsedWebhook.hostname.toLowerCase();
                const isPrivateHost =
                  host === 'localhost' ||
                  host === '::1' ||
                  host === '[::1]' ||
                  host.endsWith('.local') ||
                  host.endsWith('.internal') ||
                  /^127\./.test(host) ||
                  /^10\./.test(host) ||
                  /^169\.254\./.test(host) ||
                  /^192\.168\./.test(host) ||
                  /^172\.(1[6-9]|2\d|3[0-1])\./.test(host);

                if (parsedWebhook.protocol !== 'https:' || isPrivateHost) {
                  res.statusCode = 400;
                  res.end(JSON.stringify({ success: false, error: 'Custom webhook must be a public HTTPS URL.' }));
                  return;
                }

                const response = await fetch(parsedWebhook.toString(), {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    event: 'OTP_DISPATCH',
                    recipientMobile: cleanTo,
                    otp,
                    patientName,
                    patientRef,
                    message: messageText,
                    timestamp: new Date().toISOString()
                  })
                });

                res.statusCode = 200;
                res.end(JSON.stringify({
                  success: response.ok,
                  status: response.ok ? 'DELIVERED' : 'FAILED',
                  message: `Custom Webhook Forwarded (HTTP ${response.status})`
                }));
              } catch (err: any) {
                res.statusCode = 200;
                res.end(JSON.stringify({
                  success: false,
                  status: 'GATEWAY_ERROR',
                  message: `Failed to dispatch to custom webhook: ${err.message}`
                }));
              }
              return;
            }

            // Fallback for unset provider
            res.statusCode = 200;
            res.end(JSON.stringify({
              success: false,
              status: 'NOT_CONFIGURED',
              message: 'No active SMS Gateway provider configured.'
            }));

          } catch (err: any) {
            res.statusCode = 500;
            res.end(JSON.stringify({ error: err.message || 'Internal server error' }));
          }
        });
      });
    }
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), smsGatewayPlugin()],
  server: {
    port: 5173,
    host: true
  }
});
