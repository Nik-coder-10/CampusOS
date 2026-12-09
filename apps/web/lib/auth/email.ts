import { passwordResetTemplate, verificationTemplate } from "./templates.ts";

export interface SentEmail {
  to: string;
  subject: string;
  html: string;
}

export interface EmailProvider {
  sendVerification(email: string, token: string): Promise<void>;
  sendPasswordReset(email: string, token: string): Promise<void>;
}

function link(path: string, token: string): string {
  const base = process.env.APP_URL ?? "http://localhost:3000";
  return `${base}${path}?token=${encodeURIComponent(token)}`;
}

/** Development/mock provider: never logs tokens, reset URLs or email addresses. */
export class MockEmailProvider implements EmailProvider {
  readonly messages: SentEmail[] = [];

  async sendVerification(email: string, token: string): Promise<void> {
    const template = verificationTemplate(link("/verify-email", token));
    this.messages.push({ to: email, ...template });
  }

  async sendPasswordReset(email: string, token: string): Promise<void> {
    const template = passwordResetTemplate(link("/reset-password", token));
    this.messages.push({ to: email, ...template });
  }
}

class ResendEmailProvider implements EmailProvider {
  private readonly key: string;

  constructor(key: string) {
    this.key = key;
  }

  private async send(message: SentEmail): Promise<void> {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM ?? "CampusOS <no-reply@campusos.app>",
        to: [message.to],
        subject: message.subject,
        html: message.html,
      }),
    });
    if (!response.ok) throw new Error(`Email delivery failed (${response.status})`);
  }

  async sendVerification(email: string, token: string): Promise<void> {
    await this.send({ to: email, ...verificationTemplate(link("/verify-email", token)) });
  }

  async sendPasswordReset(email: string, token: string): Promise<void> {
    await this.send({ to: email, ...passwordResetTemplate(link("/reset-password", token)) });
  }
}

export function getEmailProvider(): EmailProvider {
  if (process.env.RESEND_API_KEY) return new ResendEmailProvider(process.env.RESEND_API_KEY);
  if (process.env.NODE_ENV === "production" || process.env.APP_ENV === "staging") {
    throw new Error("RESEND_API_KEY is required in deployed environments");
  }
  return new MockEmailProvider();
}
