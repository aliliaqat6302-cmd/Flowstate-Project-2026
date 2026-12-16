
import "dotenv/config";
import { verifySmtp, sendMail } from "./src/utils/mailer.js";

async function testEmail() {
  try {
    console.log("Checking Gmail SMTP connection...");

    await verifySmtp();

    console.log("SMTP connection successful!");

    const recipient = process.env.SMTP_FROM.match(/<(.+)>/)?.[1]
      || process.env.SMTP_FROM;

    await sendMail({
      to: recipient,
      subject: "FlowState Email Test",
      text: "Congratulations! Your FlowState email system is working successfully.",
    });

    console.log("Test email sent successfully!");
  } catch (error) {
    console.error("Email test failed:", error.message);
  }
}

testEmail();
