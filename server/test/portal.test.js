import "dotenv/config";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { unlink } from "node:fs/promises";
import bcrypt from "bcryptjs";
import { SMTPServer } from "smtp-server";
import { after, before, test } from "node:test";
import { db, connectDB, disconnectDB } from "../src/config/db.js";
import { signToken } from "../src/utils/jwt.js";
import { verifySmtp } from "../src/utils/mailer.js";

process.env.DEV_LOG_CODES = "false";
const { createApp } = await import("../src/app.js");

const email = `qa-api-${randomUUID()}@flowstate.local`;
const pendingEmail = "pending-" + email;
const recoveryEmail = "recovery-" + email;
const retryEmail = "retry-" + email;
const password = randomUUID();
const date = "2026-11-24";
let server;
let smtp;
const mailbox = [];
let origin;
let token;
let owner;

async function request(path, method = "GET", data, status = 200, auth = token) {
  const response = await fetch(origin + "/api" + path, {
    method,
    headers: {
      ...(auth ? { Authorization: "Bearer " + auth } : {}),
      ...(data ? { "Content-Type": "application/json" } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
  });
  const body = response.status === 204 ? null : await response.json();
  assert.equal(response.status, status, `${method} ${path}: ${body?.error || response.statusText}`);
  return body;
}

const create = (type, data) => request("/entities/" + type, "POST", data, 201);
const list = (type, query) => request("/entities/" + type + "/filter", "POST", { query });
const invoke = (name, data, status = 200) => request("/functions/" + name, "POST", data, status);

function received(address, subject) {
  const message = mailbox.findLast((entry) => entry.to.includes(address) && entry.body.includes("Subject: " + subject));
  assert.ok(message, "Expected SMTP message for " + subject);
  return message.body.replace(/=\r?\n/g, "").replaceAll("=3D", "=");
}

function startSignup(address) {
  return request("/auth/register", "POST", { email: " " + address.toUpperCase() + " ", password }, 201, null);
}

function verificationCode(address) {
  return received(address, "Your verification code").match(/\b\d{6}\b/)[0];
}

function verify(address, otpCode, status = 200) {
  return request("/auth/verify-otp", "POST", { email: address, otpCode }, status, null);
}

async function register(address) {
  await startSignup(address);
  await verify(address, verificationCode(address));
  return request("/auth/login", "POST", { email: address, password }, 200, null);
}

before(async () => {
  smtp = new SMTPServer({
    authOptional: true,
    disabledCommands: ["STARTTLS"],
    onData(stream, session, callback) {
      let body = "";
      stream.setEncoding("utf8");
      stream.on("data", (chunk) => { body += chunk; });
      stream.on("end", () => {
        mailbox.push({ to: session.envelope.rcptTo.map((item) => item.address), body });
        callback();
      });
    },
  });
  await new Promise((resolve, reject) => {
    smtp.once("error", reject);
    smtp.listen(0, "127.0.0.1", resolve);
  });
  process.env.SMTP_URL = "smtp://127.0.0.1:" + smtp.server.address().port;
  process.env.SMTP_FROM = "FlowState QA <qa@flowstate.local>";
  assert.equal(await verifySmtp(), true);
  await connectDB();
  server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  origin = "http://127.0.0.1:" + server.address().port;
});

after(async () => {
  if (server) {
    await db.query("DELETE FROM flowstate_users WHERE email = ANY($1::text[])", [[email, "other-" + email, pendingEmail, recoveryEmail, retryEmail]]);
    await new Promise((resolve) => server.close(resolve));
  }
  if (smtp) await new Promise((resolve) => smtp.close(resolve));
  await disconnectDB();
});

test("SMTP signup requires one-time email verification before workspace sign-in", async () => {
  const registered = await startSignup(email);
  assert.deepEqual(registered, { email, verificationSent: true });
  const challenge = await request("/auth/login", "POST", { email, password }, 403, null);
  assert.equal(challenge.code, "EMAIL_VERIFICATION_REQUIRED");
  assert.equal(challenge.access_token, undefined);
  await request("/auth/me", "GET", undefined, 401, null);
  await request("/auth/login", "POST", { email, password: {} }, 400, null);
  await request("/auth/login", "POST", { email, password: "wrong password" }, 401, null);
  await request("/auth/register", "POST", { email, password }, 409, null);
  await request("/auth/reset-password-request", "POST", { email }, 200, null);
  assert.equal(mailbox.filter((entry) => entry.to.includes(email)).length, 1);

  const code = verificationCode(email);
  const wrongCode = code === "123456" ? "654321" : "123456";
  await verify(email, wrongCode, 400);
  await request("/auth/resend-otp", "POST", { email }, 200, null);
  assert.equal(mailbox.filter((entry) => entry.to.includes(email)).length, 1);
  assert.equal((await verify(email, code)).access_token, undefined);
  await verify(email, code, 400);
  const session = await request("/auth/login", "POST", { email, password }, 200, null);
  owner = session.user.id;
  token = session.access_token;
  assert.ok(token);
  assert.equal((await request("/auth/me")).isVerified, true);
  assert.equal((await request("/auth/me", "PATCH", { name: " QA Tester " })).full_name, "QA Tester");
});

test("existing unverified accounts keep their account and password but must verify email", async () => {
  const passwordHash = await bcrypt.hash(password, 10);
  const { rows: [pending] } = await db.query(
    `INSERT INTO flowstate_users (email, password_hash, otp_code, otp_expires)
     VALUES ($1, $2, '123456', now() - interval '1 minute')
     RETURNING id, email, role, auth_version AS "authVersion"`,
    [pendingEmail, passwordHash]
  );
  const earlierSession = signToken(pending);
  await request("/auth/me", "GET", undefined, 401, earlierSession);
  await request("/auth/login", "POST", { email: pendingEmail, password }, 403, null);
  await verify(pendingEmail, "123456", 400);
  await request("/auth/resend-otp", "POST", { email: pendingEmail }, 200, null);
  const code = verificationCode(pendingEmail);
  const wrongCode = code === "123456" ? "654321" : "123456";
  for (let attempt = 0; attempt < 5; attempt++) {
    await verify(pendingEmail, wrongCode, 400);
  }
  await verify(pendingEmail, code, 400);
  await db.query("UPDATE flowstate_users SET otp_sent_at = now() - interval '31 seconds' WHERE id = $1", [pending.id]);
  await request("/auth/resend-otp", "POST", { email: pendingEmail }, 200, null);
  await verify(pendingEmail, verificationCode(pendingEmail));
  await request("/auth/me", "GET", undefined, 401, earlierSession);
  const session = await request("/auth/login", "POST", { email: pendingEmail, password }, 200, null);
  assert.equal(session.user.id, pending.id);
  assert.equal(session.user.isVerified, true);
});

test("failed signup delivery leaves an account that can immediately resend when SMTP recovers", async () => {
  const smtpUrl = process.env.SMTP_URL;
  const smtpFrom = process.env.SMTP_FROM;
  delete process.env.SMTP_URL;
  delete process.env.SMTP_FROM;
  try {
    assert.deepEqual(await startSignup(retryEmail), { email: retryEmail, verificationSent: false });
    await request("/auth/login", "POST", { email: retryEmail, password }, 403, null);
    await request("/auth/resend-otp", "POST", { email: retryEmail }, 503, null);
  } finally {
    process.env.SMTP_URL = smtpUrl;
    process.env.SMTP_FROM = smtpFrom;
  }
  await request("/auth/resend-otp", "POST", { email: retryEmail }, 200, null);
  await verify(retryEmail, verificationCode(retryEmail));
  await request("/auth/login", "POST", { email: retryEmail, password }, 200, null);
});

test("verified accounts retain their one-time SMTP password reset", async () => {
  const passwordHash = await bcrypt.hash(password, 10);
  await db.query("INSERT INTO flowstate_users (email, password_hash, is_verified) VALUES ($1, $2, true)", [recoveryEmail, passwordHash]);
  const session = await request("/auth/login", "POST", { email: recoveryEmail, password }, 200, null);
  const missing = await request("/auth/reset-password-request", "POST", { email: "missing-" + recoveryEmail }, 200, null);
  const submitted = await request("/auth/reset-password-request", "POST", { email: recoveryEmail }, 200, null);
  assert.deepEqual(submitted, missing);
  await request("/auth/reset-password-request", "POST", { email: recoveryEmail }, 200, null);
  assert.equal(mailbox.filter((entry) => entry.to.includes(recoveryEmail)).length, 1);
  const resetLink = received(recoveryEmail, "Reset your password").match(/https?:\/\/\S+/)[0];
  const resetUrl = new URL(resetLink);
  assert.equal(resetUrl.pathname, "/reset-password");
  const resetToken = resetUrl.searchParams.get("resetToken");
  assert.match(resetToken, /^[a-f0-9]{64}$/);
  const newPassword = randomUUID();
  await request("/auth/reset-password", "POST", { resetToken, newPassword }, 200, null);
  await request("/auth/reset-password", "POST", { resetToken, newPassword }, 400, null);
  await request("/auth/me", "GET", undefined, 401, session.access_token);
  await request("/auth/login", "POST", { email: recoveryEmail, password }, 401, null);
  const fresh = await request("/auth/login", "POST", { email: recoveryEmail, password: newPassword }, 200, null);
  assert.equal(fresh.user.id, session.user.id);
});

test("warehouse, fiscal year, unit, category, branch, print and contact records", async () => {
  const samples = [
    ["Warehouse", { name: "QA Warehouse", manager: "Ana" }, { manager: "Sam" }],
    ["FiscalYear", { name: "QA Year", startDate: "2026-01-01", endDate: "2026-12-31" }, { status: "closed" }],
    ["Unit", { name: "QA unit", symbol: "qa" }, { symbol: "q" }],
    ["Category", { name: "QA category" }, { description: "Audit" }],
    ["Branch", { businessName: "QA business" }, { branchName: "North" }],
    ["PrintSetting", { paperSize: "58mm" }, { paperSize: "A4" }],
    ["Customer", { name: "QA customer" }, { phone: "5550101" }],
    ["Supplier", { name: "QA supplier" }, { phone: "5550102" }],
  ];
  for (const [type, data, patch] of samples) {
    const row = await create(type, data);
    const target = `/entities/${type}/${row.id}`;
    await request(target, "PUT", patch);
    const current = await request(target);
    for (const [key, value] of Object.entries(patch)) assert.equal(current[key], value);
    await request(target, "DELETE");
    await request(target, "GET", undefined, 404);
  }

  const register = await create("CashRegister", { cashierName: "Sam", date, openingCash: 100 });
  const closed = await request("/entities/CashRegister/" + register.id, "PUT", { status: "closed", closingCash: 100 });
  assert.equal(closed.status, "closed");
});

test("purchases, sales, POS, returns and expenses reconcile with stock and cash", async () => {
  const item = await create("Product", { name: "QA Soap", unit: "pcs", costPrice: 15, sellingPrice: 40, openingStock: 10, currentStock: 10 });
  const productId = item.id;
  const stock = async () => (await request("/entities/Product/" + productId)).currentStock;
  assert.equal((await invoke("recordPurchase", { date, productId, quantity: 3, unitCost: 15 })).balanceAfter, 13);
  await invoke("recordPurchase", { date, productId, quantity: -1 }, 400);
  assert.equal((await list("Purchase", { productId })).length, 1);
  await invoke("recordSale", { productId, quantity: 14, unitPrice: 35 }, 409);
  const { sale } = await invoke("recordSale", { date, productId, quantity: 2, unitPrice: 35, sellingExpense: 4 });
  assert.equal(sale.profit, 36);
  const partial = await invoke("recordSale", { date, productId, quantity: 1, unitPrice: 40, paymentStatus: "partial", amountPaid: 12 });
  assert.equal((await list("CashTransaction", { relatedSaleId: partial.sale.id }))[0].amount, 12);
  assert.equal(await stock(), 10);

  const items = [{ productId, quantity: 2, unitPrice: 40 }];
  await invoke("recordPOSOrder", { items: [...items, { productId: randomUUID(), quantity: 1, unitPrice: 1 }], cashAmount: 100 }, 404);
  await invoke("recordPOSOrder", { items, cardAmount: 100 }, 400);
  assert.equal(await stock(), 10);
  assert.equal((await list("POSOrder", {})).length, 0);
  const { order } = await invoke("recordPOSOrder", { date, items, discount: 10, tax: 5, cashAmount: 80 });
  assert.equal(order.totalRevenue, 75);
  assert.equal(order.profit, 45);
  assert.equal(order.changeDue, 5);
  assert.equal((await list("CashTransaction", { relatedSaleId: order.id }))[0].amount, 75);
  assert.equal(await stock(), 8);
  await invoke("recordExpense", { date, amount: -7 }, 400);
  await invoke("recordExpense", { date, amount: 7, description: "QA rent" });

  const { returnRecord } = await invoke("processReturn", {
    date, originalOrderId: order.id, items: [{ productId, quantity: 1 }], refundMethod: "cash",
  });
  assert.equal(returnRecord.totalRefund, 37.5);
  await invoke("processReturn", { date, originalOrderId: order.id, items: [{ productId, quantity: 2 }] }, 409);
  assert.equal(await stock(), 9);
  assert.equal((await list("InventoryMovement", { productId })).length, 5);
  const dashboard = await invoke("getDashboard", { from: date, to: date });
  assert.equal(dashboard.sales.revenue, 185);
  assert.equal(dashboard.sales.profit, 106);
  assert.equal(dashboard.cashFlow.totalInflow, 157);
  assert.equal(dashboard.cashFlow.totalOutflow, 93.5);
  assert.equal(dashboard.cashFlow.closingBalance, 63.5);
  assert.equal(dashboard.inventory.value, 135);
  assert.deepEqual(dashboard.activity.sales, [{ date, totalRevenue: 185, profit: 106 }]);
  assert.equal(dashboard.activity.transactions.length, 4);
  assert.ok(dashboard.activity.transactions.every((transaction) => transaction.date === date));
  const emptyRange = await invoke("getDashboard", { from: "2026-11-25", to: "2026-11-25" });
  assert.equal(emptyRange.sales.count, 0);
  assert.equal(emptyRange.cashFlow.openingBalance, 63.5);
  assert.deepEqual(emptyRange.activity, { sales: [], transactions: [] });
});

test("branch logo upload and retrieval", async () => {
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lGsAAAAASUVORK5CYII=", "base64");
  const form = new FormData();
  form.set("file", new Blob([png], { type: "image/png" }), "qa-logo.png");
  const response = await fetch(origin + "/api/upload", { method: "POST", headers: { Authorization: "Bearer " + token }, body: form });
  assert.equal(response.status, 201);
  const { file_url: path } = await response.json();
  assert.match(path, /^\/uploads\/\d+-[a-f0-9]{16}\.png$/);
  try {
    const asset = await fetch(origin + path);
    assert.equal(asset.status, 200);
    assert.deepEqual(Buffer.from(await asset.arrayBuffer()), png);
  } finally {
    await unlink(new URL(".." + path, import.meta.url));
  }
});

test("customer email sign-in, one-time code, token isolation and revocation", async () => {
  const address = "customer-" + email;
  const customer = await create("Customer", { name: "QA Portal Customer", email: address, phone: "555-0102", openingBalance: 500 });
  const path = "/customer-portal/access/" + customer.id;
  const grant = await request(path, "PUT", { email: address });
  const credentials = { accessId: grant.id, email: address };
  await request("/customer-portal/code", "POST", { ...credentials, email: "unknown@flowstate.local" }, 200, null);
  assert.equal(mailbox.filter((entry) => entry.to.includes(address)).length, 0);
  await request("/customer-portal/code", "POST", credentials, 200, null);
  await request("/customer-portal/code", "POST", credentials, 200, null);
  assert.equal(mailbox.filter((entry) => entry.to.includes(address)).length, 1);

  const code = received(address, "Your FlowState customer sign-in code").match(/is: (\d{6})/)[1];
  const invalidCode = code === "000000" ? "000001" : "000000";
  await request("/customer-portal/verify", "POST", { ...credentials, code: invalidCode }, 400, null);
  const session = await request("/customer-portal/verify", "POST", { ...credentials, code }, 200, null);
  await request("/customer-portal/verify", "POST", { ...credentials, code }, 400, null);
  const profile = await request("/customer-portal/me", "GET", undefined, 200, session.access_token);
  assert.equal(profile.name, "QA Portal Customer");
  assert.equal(profile.email, address);
  assert.deepEqual(Object.keys(profile).sort(), ["email", "name", "workspace"]);
  await request("/auth/me", "GET", undefined, 401, session.access_token);
  await request("/entities/Product", "GET", undefined, 401, session.access_token);
  await request("/customer-portal/me", "GET", undefined, 401);
  await request(path, "DELETE", undefined, 204);
  await request("/customer-portal/me", "GET", undefined, 401, session.access_token);
});

test("account boundary and confirmed removal of test records", async () => {
  const other = await register("other-" + email);
  const products = await list("Product", {});
  assert.ok(products.length > 0);
  await request("/entities/Product/" + products[0].id, "GET", undefined, 404, other.access_token);
  await request("/auth/me", "DELETE", { confirmation: "Cancel" }, 400);
  await request("/auth/me", "DELETE", { confirmation: "DELETE" }, 204);
  await request("/auth/me", "GET", undefined, 401);
  const { rows: [row] } = await db.query("SELECT count(*)::int AS total FROM flowstate_entities WHERE owner_user_id = $1", [owner]);
  assert.equal(row.total, 0);
  assert.equal((await request("/auth/me", "GET", undefined, 200, other.access_token)).id, other.user.id);
});
