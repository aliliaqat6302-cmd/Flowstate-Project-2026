import nodemailer from "nodemailer";

let transport;
let transportUrl;

export function mailUnavailable() {
  return Object.assign(new Error("Email delivery is temporarily unavailable. Please try again."), { status: 503 });
}

function smtpTransport(url) {
  if (!transport || transportUrl !== url) {
    const connection = new URL(url);
    if (!["smtp:", "smtps:"].includes(connection.protocol)) {
      throw Object.assign(new Error("Invalid SMTP protocol"), { code: "SMTP_PROTOCOL" });
    }
    const local = ["127.0.0.1", "localhost", "[::1]"].includes(connection.hostname);
    transport = nodemailer.createTransport({
      url,
      requireTLS: connection.protocol === "smtp:" && (!local || process.env.NODE_ENV === "production"),
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
    transportUrl = url;
  }
  return transport;
}

export function verifySmtp() {
  const { SMTP_URL, SMTP_FROM } = process.env;
  if (!SMTP_URL || !SMTP_FROM) {
    throw Object.assign(new Error("SMTP configuration incomplete"), { code: "SMTP_NOT_CONFIGURED" });
  }
  return smtpTransport(SMTP_URL).verify();
}

export async function sendMail({ to, subject, text }) {
  const url = process.env.SMTP_URL;
  const from = process.env.SMTP_FROM;
  const production = process.env.NODE_ENV === "production";

  if (!url && !from && !production && process.env.DEV_LOG_CODES === "true") {
    console.log("[local email] %s <%s>\n%s", subject, to, text);
    return;
  }
  if (!url || !from) throw mailUnavailable();

  try {
    const delivery = await smtpTransport(url).sendMail({ from, to, subject, text });
    if (!delivery.accepted.length) throw new Error("SMTP rejected the recipient");
  } catch (error) {
    console.error("[mail] SMTP delivery failed:", error.code || "delivery error");
    throw mailUnavailable();
  }
}

export function sendOtpEmail(to, code) {
  return sendMail({
    to,
    subject: "Your verification code",
    text: `Your verification code is: ${code}\n\nThis code expires in 10 minutes.`,
  });
}

export function sendCustomerCode(to, code) {
  return sendMail({
    to,
    subject: "Your FlowState customer sign-in code",
    text: `Your customer sign-in code is: ${code}\n\nThis code expires in 10 minutes.`,
  });
}

export function sendResetEmail(to, resetToken, clientOrigin = "http://localhost:5173") {
  const link = new URL("/reset-password", clientOrigin);
  link.searchParams.set("resetToken", resetToken);
  return sendMail({
    to,
    subject: "Reset your password",
    text: `Reset your password using this link:\n${link}\n\nThis link expires in 30 minutes. If you didn't request this, you can ignore this email.`,
  });
}
