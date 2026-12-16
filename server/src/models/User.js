import { db } from "../config/db.js";

const USER_FIELDS = `id, email, full_name, role, auth_version AS "authVersion", otp_attempts AS "otpAttempts", is_verified AS "isVerified",
  password_hash AS "passwordHash", otp_code AS "otpCode", otp_expires AS "otpExpires",
  reset_token_expires AS "resetTokenExpires", created_date, updated_date`;

async function getUser(sql, values) {
  const { rows } = await db.query(sql, values);
  return rows[0] ?? null;
}

export function canStaffSignIn(user) {
  return Boolean(user?.isVerified);
}

export function publicUser({ id, email, full_name, role, isVerified, created_date, updated_date }) {
  return { id, email, full_name, role, isVerified, created_date, updated_date };
}

export default {
  findById(id) {
    return getUser(`SELECT ${USER_FIELDS} FROM flowstate_users WHERE id = $1`, [id]);
  },

  updateProfile(id, name) {
    return getUser(
      `UPDATE flowstate_users SET full_name = $2, updated_date = now()
       WHERE id = $1 RETURNING ${USER_FIELDS}`,
      [id, name]
    );
  },

  remove(id) {
    return getUser("DELETE FROM flowstate_users WHERE id = $1 RETURNING id", [id]);
  },

  findByEmail(email) {
    return getUser(`SELECT ${USER_FIELDS} FROM flowstate_users WHERE email = $1`, [email]);
  },

  findByResetToken(token) {
    return getUser(`SELECT ${USER_FIELDS} FROM flowstate_users WHERE reset_token = $1`, [token]);
  },

  register(email, passwordHash, code, expires) {
    return getUser(
      `INSERT INTO flowstate_users (email, password_hash, otp_code, otp_expires, otp_sent_at)
       VALUES ($1, $2, $3, $4, now())
       ON CONFLICT (email) DO NOTHING
       RETURNING ${USER_FIELDS}`,
      [email, passwordHash, code, expires]
    );
  },

  verifyOtp(id, code) {
    return getUser(
      `UPDATE flowstate_users
       SET is_verified = true, otp_code = NULL, otp_expires = NULL, otp_attempts = 0,
           otp_sent_at = NULL, auth_version = auth_version + 1, updated_date = now()
       WHERE id = $1 AND NOT is_verified AND otp_code = $2 AND otp_expires >= now() AND otp_attempts < 5
       RETURNING ${USER_FIELDS}`,
      [id, code]
    );
  },

  async recordOtpFailure(id, expectedCode) {
    await db.query(
      `UPDATE flowstate_users SET otp_attempts = otp_attempts + 1
       WHERE id = $1 AND otp_code = $2 AND otp_attempts < 5`,
      [id, expectedCode]
    );
  },

  setOtp(email, code, expires) {
    return getUser(
      `UPDATE flowstate_users SET otp_code = $2, otp_expires = $3, otp_attempts = 0,
           otp_sent_at = now(), updated_date = now()
       WHERE email = $1 AND NOT is_verified
         AND (otp_sent_at IS NULL OR otp_sent_at <= now() - interval '30 seconds')
       RETURNING email`,
      [email, code, expires]
    );
  },

  async clearOtp(email, code, expires) {
    await db.query(
      `UPDATE flowstate_users SET otp_code = NULL, otp_expires = NULL, otp_sent_at = NULL, otp_attempts = 0
       WHERE email = $1 AND otp_code = $2 AND otp_expires = $3`,
      [email, code, expires]
    );
  },

  setResetToken(email, token, expires, resendThreshold) {
    return getUser(
      `UPDATE flowstate_users SET reset_token = $2, reset_token_expires = $3, updated_date = now()
       WHERE email = $1 AND is_verified
         AND (reset_token_expires IS NULL OR reset_token_expires <= $4)
       RETURNING email`,
      [email, token, expires, resendThreshold]
    );
  },

  async clearResetToken(email, token) {
    await db.query(
      `UPDATE flowstate_users SET reset_token = NULL, reset_token_expires = NULL
       WHERE email = $1 AND reset_token = $2`,
      [email, token]
    );
  },

  resetPassword(id, token, passwordHash) {
    return getUser(
      `UPDATE flowstate_users
       SET password_hash = $3, reset_token = NULL, reset_token_expires = NULL,
           auth_version = auth_version + 1, updated_date = now()
       WHERE id = $1 AND reset_token = $2 AND reset_token_expires >= now()
       RETURNING id`,
      [id, token, passwordHash]
    );
  },

  upsertAdmin(email, passwordHash) {
    return getUser(
      `INSERT INTO flowstate_users (email, password_hash, is_verified, role)
       VALUES ($1, $2, true, 'admin')
       ON CONFLICT (email) DO UPDATE
       SET password_hash = EXCLUDED.password_hash, is_verified = true, role = 'admin',
           otp_code = NULL, otp_expires = NULL, updated_date = now()
       RETURNING id, email`,
      [email, passwordHash]
    );
  },
};
