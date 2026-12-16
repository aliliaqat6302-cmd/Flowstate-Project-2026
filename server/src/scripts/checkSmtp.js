import "dotenv/config";
import { verifySmtp } from "../utils/mailer.js";

try {
  await verifySmtp();
  console.log("SMTP connection verified. Use signup and password reset to check inbox delivery.");
} catch (error) {
  switch (error.code) {
    case "SMTP_NOT_CONFIGURED":
      console.error("Set SMTP_URL and SMTP_FROM in server/.env.");
      break;
    case "EAUTH":
      console.error("SMTP authentication failed. Check the username and app password.");
      break;
    case "SMTP_PROTOCOL":
    case "ERR_INVALID_URL":
      console.error("Check SMTP_URL. Use smtps:// or smtp:// and URL-encode credentials.");
      break;
    default:
      console.error("Could not verify SMTP. Check the host, port, network, and TLS settings.");
  }
  process.exitCode = 1;
}
