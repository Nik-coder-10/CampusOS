export interface EmailProvider {
  sendVerification(email: string, token: string): Promise<void>;
  sendPasswordReset(email: string, token: string): Promise<void>;
}

function link(path: string, token: string): string {
  const base = process.env.APP_URL ?? "http://localhost:3000";
  return `${base}${path}?token=${encodeURIComponent(token)}`;
}

class ConsoleEmailProvider implements EmailProvider {
  async sendVerification(email: string, token: string): Promise<void> {
    console.info(`[email:dev] verification for ${email}: ${link("/verify-email", token)}`);
  }

  async sendPasswordReset(email: string, token: string): Promise<void> {
    console.info(`[email:dev] password reset for ${email}: ${link("/reset-password", token)}`);
  }
}

class ResendEmailProvider implements EmailProvider {
  private readonly key: string;

  constructor(key: string) {
    this.key = key;
  }

  private async send(to: string, subject: string, html: string): Promise<void> {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM ?? "CampusOS <no-reply@campusos.app>",
        to: [to],
        subject,
        html,
      }),
    });
    if (!response.ok) throw new Error("Email delivery failed");
  }

  async sendVerification(email: string, token: string): Promise<void> {
    await this.send(email, "Verify your CampusOS email", `Verify: <a href="${link("/verify-email", token)}">${link("/verify-email", token)}</a>`);
  }

  async sendPasswordReset(email: string, token: string): Promise<void> {
    await this.send(email, "Reset your CampusOS password", `Reset: <a href="${link("/reset-password", token)}">${link("/reset-password", token)}</a>`);
  }
}

export function getEmailProvider(): EmailProvider {
  if (process.env.RESEND_API_KEY) return new ResendEmailProvider(process.env.RESEND_API_KEY);
  if (process.env.NODE_ENV === "production") {
    throw new Error("RESEND_API_KEY is required in production for email verification");
  }
  return new ConsoleEmailProvider();
}
