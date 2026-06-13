import { resend, EMAIL_FROM } from "@/lib/email";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? "SaaS Billing Dashboard";

async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  if (!resend) {
    console.log(`[Email skipped — no RESEND_API_KEY] To: ${to}, Subject: ${subject}`);
    return { success: true, skipped: true };
  }

  const { error } = await resend.emails.send({
    from: EMAIL_FROM,
    to,
    subject,
    html,
  });

  if (error) {
    console.error("Failed to send email:", error);
    throw new Error("Failed to send email");
  }

  return { success: true, skipped: false };
}

export async function sendWelcomeEmail({
  to,
  name,
  organizationName,
}: {
  to: string;
  name: string;
  organizationName: string;
}) {
  return sendEmail({
    to,
    subject: `Welcome to ${APP_NAME}`,
    html: `
      <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto;">
        <h1 style="color: #1e40af;">Welcome to ${APP_NAME}!</h1>
        <p>Hi ${name},</p>
        <p>Your account and organization <strong>${organizationName}</strong> have been created successfully.</p>
        <p>You're on the <strong>Free</strong> plan — 1 user and up to 5 projects.</p>
        <p style="margin-top: 24px;">
          <a href="${APP_URL}/dashboard" style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
            Go to Dashboard
          </a>
        </p>
        <p style="color: #6b7280; font-size: 14px; margin-top: 32px;">
          If you didn't create this account, please ignore this email.
        </p>
      </div>
    `,
  });
}

export async function sendPasswordResetEmail({
  to,
  name,
  token,
}: {
  to: string;
  name: string;
  token: string;
}) {
  const resetUrl = `${APP_URL}/reset-password?token=${token}`;

  return sendEmail({
    to,
    subject: `Reset your ${APP_NAME} password`,
    html: `
      <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto;">
        <h1 style="color: #1e40af;">Reset your password</h1>
        <p>Hi ${name},</p>
        <p>We received a request to reset your password. Click the button below to choose a new one.</p>
        <p style="margin-top: 24px;">
          <a href="${resetUrl}" style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
            Reset Password
          </a>
        </p>
        <p style="color: #6b7280; font-size: 14px; margin-top: 24px;">
          This link expires in 1 hour. If you didn't request a reset, you can safely ignore this email.
        </p>
        <p style="color: #9ca3af; font-size: 12px; word-break: break-all;">
          ${resetUrl}
        </p>
      </div>
    `,
  });
}

export async function sendPaymentFailedEmail({
  to,
  name,
  planName,
}: {
  to: string;
  name: string;
  planName: string;
}) {
  return sendEmail({
    to,
    subject: `Payment failed — action required`,
    html: `
      <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto;">
        <h1 style="color: #dc2626;">Payment failed</h1>
        <p>Hi ${name},</p>
        <p>We were unable to process your payment for the <strong>${planName}</strong> plan.</p>
        <p>Please update your payment method to avoid service interruption.</p>
        <p style="margin-top: 24px;">
          <a href="${APP_URL}/billing" style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
            Update Payment Method
          </a>
        </p>
      </div>
    `,
  });
}

export async function sendSubscriptionCancelledEmail({
  to,
  name,
  planName,
  endDate,
}: {
  to: string;
  name: string;
  planName: string;
  endDate?: string;
}) {
  return sendEmail({
    to,
    subject: `Your ${planName} subscription has been cancelled`,
    html: `
      <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto;">
        <h1 style="color: #1e40af;">Subscription cancelled</h1>
        <p>Hi ${name},</p>
        <p>Your <strong>${planName}</strong> subscription has been cancelled.</p>
        ${
          endDate
            ? `<p>You'll retain access until <strong>${endDate}</strong>, then your account will move to the Free plan.</p>`
            : `<p>Your account has been moved to the Free plan.</p>`
        }
        <p style="margin-top: 24px;">
          <a href="${APP_URL}/billing" style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
            View Billing
          </a>
        </p>
      </div>
    `,
  });
}
