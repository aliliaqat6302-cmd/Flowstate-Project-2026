import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET;
const EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

if (!SECRET) {
  console.warn(
    "[jwt] WARNING: JWT_SECRET is not set. Set it in server/.env before running in production."
  );
}

export function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role, ver: user.authVersion },
    SECRET || "dev-only-insecure-secret",
    { expiresIn: EXPIRES_IN, audience: "flowstate-staff" }
  );
}

export function verifyToken(token) {
  const payload = jwt.verify(token, SECRET || "dev-only-insecure-secret", { algorithms: ["HS256"] });
  if (typeof payload === "string" || (payload.aud !== undefined && payload.aud !== "flowstate-staff")) {
    throw new Error("Invalid session audience");
  }
  return payload;
}

export function signCustomerToken(access) {
  return jwt.sign({ sub: access.id, ver: access.version }, SECRET || "dev-only-insecure-secret", {
    expiresIn: "8h",
    audience: "flowstate-customer",
  });
}

export function verifyCustomerToken(token) {
  return jwt.verify(token, SECRET || "dev-only-insecure-secret", {
    algorithms: ["HS256"],
    audience: "flowstate-customer",
  });
}
