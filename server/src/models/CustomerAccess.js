import { db } from "../config/db.js";

const eligible = "c.entity_type = 'Customer' AND c.data->>'status' IS DISTINCT FROM 'inactive'";

async function row(query, params) {
  const { rows } = await db.query(query, params);
  return rows[0] ?? null;
}

export const CustomerAccess = {
  get(owner, customer) {
    return row(
      `SELECT a.id, a.email FROM flowstate_customer_access a
       JOIN flowstate_entities c ON c.id = a.customer_id
       WHERE c.owner_user_id = $1 AND c.id = $2 AND c.entity_type = 'Customer'`,
      [owner, customer],
    );
  },

  save(owner, customer, email) {
    return row(
      `INSERT INTO flowstate_customer_access (customer_id, email)
       SELECT c.id, $3 FROM flowstate_entities c
       WHERE c.owner_user_id = $1 AND c.id = $2 AND ${eligible}
       ON CONFLICT (customer_id) DO UPDATE
       SET email = EXCLUDED.email, version = flowstate_customer_access.version + 1,
           code_digest = NULL, code_expires = NULL, code_sent_at = NULL, code_attempts = 0
       RETURNING id, email`,
      [owner, customer, email],
    );
  },

  revoke(owner, customer) {
    return row(
      `DELETE FROM flowstate_customer_access a USING flowstate_entities c
       WHERE c.id = a.customer_id AND c.owner_user_id = $1 AND c.id = $2 AND c.entity_type = 'Customer'
       RETURNING a.id`,
      [owner, customer],
    );
  },

  issue(id, email, digest) {
    return row(
      `UPDATE flowstate_customer_access a
       SET code_digest = $3, code_expires = now() + interval '10 minutes', code_sent_at = now(), code_attempts = 0
       FROM flowstate_entities c
       WHERE a.id = $1 AND a.email = $2 AND a.customer_id = c.id AND ${eligible}
         AND (a.code_sent_at IS NULL OR a.code_sent_at <= now() - interval '30 seconds')
       RETURNING a.email`,
      [id, email, digest],
    );
  },

  cancelCode(id, digest) {
    return db.query(
      `UPDATE flowstate_customer_access
       SET code_digest = NULL, code_expires = NULL, code_sent_at = NULL
       WHERE id = $1 AND code_digest = $2`,
      [id, digest],
    );
  },

  async verify(id, email, digest) {
    const result = await row(
      `UPDATE flowstate_customer_access a
       SET code_attempts = code_attempts + 1,
           code_digest = CASE WHEN code_digest = $3 THEN NULL ELSE code_digest END
       FROM flowstate_entities c
       WHERE a.id = $1 AND a.email = $2 AND a.customer_id = c.id AND ${eligible}
         AND code_digest IS NOT NULL AND code_expires >= now() AND code_attempts < 5
       RETURNING a.id, a.version, (a.code_digest IS NULL) AS verified`,
      [id, email, digest],
    );
    return result?.verified ? result : null;
  },

  profile(id, version) {
    return row(
      `SELECT c.data->>'name' AS name, a.email, c.owner_user_id AS "ownerId"
       FROM flowstate_customer_access a
       JOIN flowstate_entities c ON c.id = a.customer_id
       WHERE a.id = $1 AND a.version = $2 AND ${eligible}`,
      [id, version],
    );
  },
};
