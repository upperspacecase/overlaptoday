import { Resend } from 'resend';

let connectionSettings: any;

async function getCredentials() {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY
    ? 'repl ' + process.env.REPL_IDENTITY
    : process.env.WEB_REPL_RENEWAL
    ? 'depl ' + process.env.WEB_REPL_RENEWAL
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=resend',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  if (!connectionSettings || (!connectionSettings.settings.api_key)) {
    throw new Error('Resend not connected');
  }
  return { apiKey: connectionSettings.settings.api_key, fromEmail: connectionSettings.settings.from_email };
}

export async function getUncachableResendClient() {
  const { apiKey, fromEmail } = await getCredentials();
  return {
    client: new Resend(apiKey),
    fromEmail: fromEmail
  };
}

export async function sendPasswordResetEmail(to: string, resetToken: string) {
  const { client, fromEmail } = await getUncachableResendClient();
  
  // Get base URL from REPLIT_DOMAINS or fallback to localhost
  let baseUrl = 'http://localhost:5000';
  if (process.env.REPLIT_DOMAINS) {
    const domain = process.env.REPLIT_DOMAINS.split(',')[0].trim();
    // Add https:// if the domain doesn't already have a scheme
    const urlWithScheme = domain.startsWith('http') ? domain : `https://${domain}`;
    // Remove trailing slash if present
    baseUrl = urlWithScheme.replace(/\/$/, '');
  }
  
  const resetUrl = `${baseUrl}/reset-password?token=${resetToken}`;
  
  await client.emails.send({
    from: fromEmail,
    to,
    subject: 'Reset Your Password - overlap.today',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); padding: 30px; border-radius: 8px; margin-bottom: 30px;">
            <h1 style="color: #FFD700; margin: 0; font-size: 24px;">overlap.today</h1>
          </div>
          
          <h2 style="color: #1e293b; margin-top: 0;">Reset Your Password</h2>
          
          <p>We received a request to reset your password for your overlap.today account.</p>
          
          <p>Click the button below to reset your password. This link will expire in 1 hour.</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" style="display: inline-block; background-color: #FFD700; color: #1e293b; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">Reset Password</a>
          </div>
          
          <p style="color: #64748b; font-size: 14px;">If the button doesn't work, copy and paste this link into your browser:</p>
          <p style="color: #64748b; font-size: 14px; word-break: break-all;">${resetUrl}</p>
          
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;">
          
          <p style="color: #94a3b8; font-size: 13px;">If you didn't request a password reset, you can safely ignore this email. Your password will not be changed.</p>
          
          <p style="color: #94a3b8; font-size: 13px;">This link will expire in 1 hour for security reasons.</p>
        </body>
      </html>
    `,
    text: `
Reset Your Password

We received a request to reset your password for your overlap.today account.

Click the link below to reset your password. This link will expire in 1 hour.

${resetUrl}

If you didn't request a password reset, you can safely ignore this email. Your password will not be changed.
    `.trim(),
  });
}
