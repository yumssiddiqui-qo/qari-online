export async function sendTransactionalEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ sent: boolean; provider: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "Qari Online <noreply@qarionline.com>";

  if (!apiKey) {
    console.info(`[EMAIL FALLBACK] To=${to} | Subject=${subject}`);
    return { sent: true, provider: "console" };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to, subject, html }),
    });
    return { sent: res.ok, provider: "resend" };
  } catch {
    return { sent: false, provider: "resend" };
  }
}
