import nodemailer from 'nodemailer';

interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

let etherealAccount: nodemailer.TestAccount | null = null;

async function getTransporter() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);

  if (host && user && pass) {
    // Standard custom/Gmail/Brevo/Resend free SMTP
    return {
      transporter: nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass }
      }),
      fromEmail: process.env.SMTP_FROM || `"Finot Elyas Shop" <${user}>`
    };
  }

  // Fallback: Use free Ethereal Email test service if SMTP env vars aren't configured
  if (!etherealAccount) {
    try {
      etherealAccount = await nodemailer.createTestAccount();
      console.log('Created free Ethereal SMTP test account for email delivery:', etherealAccount.user);
    } catch (err) {
      console.warn('Failed to create Ethereal test account, will use console mailer fallback:', err);
    }
  }

  if (etherealAccount) {
    return {
      transporter: nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: etherealAccount.user,
          pass: etherealAccount.pass
        }
      }),
      fromEmail: '"Finot Elyas Orthodox Shop" <noreply@finotelyas.com>',
      isEthereal: true
    };
  }

  return null;
}

export async function sendEmail(options: SendMailOptions): Promise<{ success: boolean; messageId?: string; previewUrl?: string }> {
  try {
    const config = await getTransporter();

    if (!config) {
      console.log('=== EMAIL (FALLBACK CONSOLE) ===');
      console.log(`To: ${options.to}`);
      console.log(`Subject: ${options.subject}`);
      console.log(`Body: ${options.text || options.html}`);
      console.log('=================================');
      return { success: true };
    }

    const info = await config.transporter.sendMail({
      from: config.fromEmail,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text || options.html.replace(/<[^>]*>?/gm, '')
    });

    let previewUrl: string | undefined = undefined;
    if (config.isEthereal) {
      previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
      if (previewUrl) {
        console.log(`[Free Email Sent] Preview email at: ${previewUrl}`);
      }
    }

    return {
      success: true,
      messageId: info.messageId,
      previewUrl
    };
  } catch (error: any) {
    console.error('Error sending email:', error);
    return { success: false };
  }
}

export async function sendPasswordResetEmail(email: string, otpCode: string, username: string) {
  const subject = '🔑 Finot Elyas Shop - Password Reset Code';
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e2d8; rounded: 16px; background-color: #fcfcfb;">
      <div style="background-color: #2a1b18; padding: 20px; text-align: center; border-radius: 12px; color: #ffffff;">
        <h2 style="margin: 0; color: #f3e8ca;">Finot Elyas Orthodox Shop</h2>
        <p style="margin: 5px 0 0; font-size: 13px; color: #e2c285;">Account Password Reset Security Code</p>
      </div>
      <div style="padding: 24px 12px; color: #2d2d2d;">
        <p>Hello <strong>${username}</strong>,</p>
        <p>We received a request to reset the password for your account associated with <strong>${email}</strong>.</p>
        <div style="background-color: #f5f5f0; padding: 18px; border-radius: 12px; text-align: center; margin: 20px 0; border: 1px border-[#e2e2d8];">
          <p style="margin: 0 0 8px; font-size: 12px; font-weight: bold; color: #5a5a40; text-transform: uppercase;">Your 6-Digit Password Reset Verification Code:</p>
          <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #2a1b18; font-family: monospace;">${otpCode}</span>
        </div>
        <p style="font-size: 13px; color: #666;">This verification code will expire in 15 minutes. If you did not request a password reset, please ignore this email or notify the shop owner.</p>
      </div>
      <div style="border-top: 1px solid #e2e2d8; padding-top: 12px; text-align: center; font-size: 11px; color: #888;">
        &copy; ${new Date().getFullYear()} Finot Elyas Church Supplies & Merchandising Management System
      </div>
    </div>
  `;

  return sendEmail({ to: email, subject, html });
}

export async function sendForgotUsernameEmail(email: string, username: string, name: string) {
  const subject = '👤 Finot Elyas Shop - Account Username Recovery';
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e2d8; rounded: 16px; background-color: #fcfcfb;">
      <div style="background-color: #2a1b18; padding: 20px; text-align: center; border-radius: 12px; color: #ffffff;">
        <h2 style="margin: 0; color: #f3e8ca;">Finot Elyas Orthodox Shop</h2>
        <p style="margin: 5px 0 0; font-size: 13px; color: #e2c285;">Account Username Recovery</p>
      </div>
      <div style="padding: 24px 12px; color: #2d2d2d;">
        <p>Hello <strong>${name}</strong>,</p>
        <p>We received a request to recover the username for the account associated with <strong>${email}</strong>.</p>
        <div style="background-color: #f5f5f0; padding: 18px; border-radius: 12px; text-align: center; margin: 20px 0; border: 1px border-[#e2e2d8];">
          <p style="margin: 0 0 8px; font-size: 12px; font-weight: bold; color: #5a5a40; text-transform: uppercase;">Your Account Username is:</p>
          <span style="font-size: 24px; font-weight: bold; color: #2a1b18; font-family: monospace;">${username}</span>
        </div>
        <p style="font-size: 13px; color: #666;">You can now return to the login screen and enter your username along with your password.</p>
      </div>
      <div style="border-top: 1px solid #e2e2d8; padding-top: 12px; text-align: center; font-size: 11px; color: #888;">
        &copy; ${new Date().getFullYear()} Finot Elyas Church Supplies & Merchandising Management System
      </div>
    </div>
  `;

  return sendEmail({ to: email, subject, html });
}
