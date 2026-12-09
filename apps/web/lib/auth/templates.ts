function shell(title: string, content: string): string {
  return `<!doctype html><html><body style="margin:0;background:#f7f6f4;font-family:Inter,Arial,sans-serif;color:#1c1c1f">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 12px">
    <table role="presentation" width="100%" style="max-width:520px;background:#ffffff;border:1px solid #e7e5e2;border-radius:12px">
      <tr><td style="padding:28px 32px 8px;font-size:20px;font-weight:600">CampusOS</td></tr>
      <tr><td style="padding:8px 32px 24px;font-size:15px;line-height:1.6">
        <h1 style="font-size:18px;margin:0 0 12px">${title}</h1>
        ${content}
      </td></tr>
      <tr><td style="padding:16px 32px;border-top:1px solid #e7e5e2;color:#6b6b70;font-size:11px">
        CampusOS · Student companion for JECRC University · No ERP credentials are ever requested by email.
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
}

export function verificationTemplate(url: string): { subject: string; html: string } {
  return {
    subject: "Verify your CampusOS email",
    html: shell(
      "Verify your email",
      `<p>Confirm your address to activate your CampusOS account.</p>
       <p><a href="${url}" style="background:#b4231a;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block">Verify email</a></p>
       <p style="color:#6b6b70">This link expires in 24 hours. If you did not create an account, ignore this message.</p>`,
    ),
  };
}

export function passwordResetTemplate(url: string): { subject: string; html: string } {
  return {
    subject: "Reset your CampusOS password",
    html: shell(
      "Reset your password",
      `<p>Use the button below to choose a new CampusOS password.</p>
       <p><a href="${url}" style="background:#b4231a;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block">Reset password</a></p>
       <p style="color:#6b6b70">This link expires in 1 hour and can be used once. If it was not requested by you, ignore this message.</p>`,
    ),
  };
}
