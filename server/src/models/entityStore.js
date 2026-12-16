import { db } from "../config/db.js";

const SCOPED_ENTITY = "owner_user_id = $1 AND entity_type = $2";
const VALID_ID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

function invalidField(path, message) {
  return Object.assign(new Error(`${path}: ${message}`), { name: "ValidationError" });
}

function castValue(type, value, path) {
  if (type === String && ["string", "number", "boolean"].includes(typeof value)) {
    return String(value);
  }
  if (type === Number && ["string", "number", "boolean"].includes(typeof value)) {
    if (value === "") return null;
    const number = Number(value);
    if (Number.isFinite(number)) return number;
  }
  if (type === Boolean) {
    if ([true, "true", 1, "1", "yes"].includes(value)) return true;
    if ([false, "false", 0, "0", "no"].includes(value)) return false;
  }
  if (Array.isArray(type)) {
    const items = Array.isArray(value) ? value : [value];
    return items.map((item, index) => {
      if (item === null) return null;
      return normalizeFields(type[0], item, true, `${path}.${index}.`);
    });
  }
  throw invalidField(path, "Invalid value");
}

function normalizeFields(fields, input, useDefaults, prefix = "") {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw invalidField(prefix || "data", "Expected an object");
  }

  const data = {};
  for (const [key, definition] of Object.entries(fields)) {
    const field = typeof definition === "function" ? { type: definition } : definition;
    const provided = Object.hasOwn(input, key);
    if (!provided && !useDefaults) continue;
    const inputValue = provided ? input[key] : field.default;
    const path = prefix + key;
    const value = inputValue == null ? inputValue : castValue(field.type, inputValue, path);
    if (field.required && (value == null || value === "")) {
      throw invalidField(path, "Required");
    }
    if (field.enum && value != null && !field.enum.includes(value)) {
      throw invalidField(path, "Invalid option");
    }
    if (value !== undefined) data[key] = value;
  }
  return data;
}

function publicEntity({ id, data, created_date, updated_date }) {
  return { ...data, id, created_date, updated_date };
}

function sortClause(sort, fields, values) {
  if (typeof sort !== "string") throw invalidField("sort", "Expected a string");

  const clauses = [];
  for (const key of sort.trim().split(/\s+/)) {
    if (!key) continue;
    const descending = key.startsWith("-");
    const field = descending ? key.slice(1) : key;
    const direction = descending ? "DESC NULLS LAST" : "ASC NULLS FIRST";
    if (field === "created_date" || field === "updated_date") {
      clauses.push(`${field} ${descending ? "DESC" : "ASC"}`);
    } else if (Object.hasOwn(fields, field)) {
      values.push(field);
      clauses.push(`data -> ($${values.length}::text) ${direction}`);
    }
  }
  clauses.push("id DESC");
  return clauses.join(", ");
}

export function defineEntity(name, fields) {
  return {
    async list(ownerUserId, { filter = {}, sort = "-created_date", limit }, client = db) {
      const values = [ownerUserId, name];
      let where = SCOPED_ENTITY;
      if (Object.keys(filter).length) {
        if (Object.keys(filter).some((key) => !Object.hasOwn(fields, key))) return [];
        values.push(normalizeFields(fields, filter, false));
        where += " AND data @> $3::jsonb";
      }

      const order = sortClause(sort, fields, values);
      values.push(limit);
      const { rows } = await client.query(
        `SELECT id, data, created_date, updated_date FROM flowstate_entities
         WHERE ${where} ORDER BY ${order} LIMIT $${values.length}`,
        values
      );
      return rows.map(publicEntity);
    },

    async get(ownerUserId, id, client = db, { forUpdate = false } = {}) {
      if (typeof id !== "string" || !VALID_ID.test(id)) return null;
      const { rows } = await client.query(
        `SELECT id, data, created_date, updated_date FROM flowstate_entities
         WHERE ${SCOPED_ENTITY} AND id = $3${forUpdate ? " FOR UPDATE" : ""}`,
        [ownerUserId, name, id]
      );
      return rows[0] ? publicEntity(rows[0]) : null;
    },

    async create({ ownerUserId, ...input }, client = db) {
      const data = normalizeFields(fields, input, true);
      const { rows } = await client.query(
        `INSERT INTO flowstate_entities (owner_user_id, entity_type, data)
         VALUES ($1, $2, $3) RETURNING id, data, created_date, updated_date`,
        [ownerUserId, name, data]
      );
      return publicEntity(rows[0]);
    },

    async update(ownerUserId, id, input, client = db) {
      if (typeof id !== "string" || !VALID_ID.test(id)) return null;
      const data = normalizeFields(fields, input, false);
      const { rows } = await client.query(
        `UPDATE flowstate_entities SET data = data || $4::jsonb, updated_date = now()
         WHERE ${SCOPED_ENTITY} AND id = $3
         RETURNING id, data, created_date, updated_date`,
        [ownerUserId, name, id, data]
      );
      return rows[0] ? publicEntity(rows[0]) : null;
    },

    async remove(ownerUserId, id, client = db) {
      if (typeof id !== "string" || !VALID_ID.test(id)) return false;
      const { rowCount } = await client.query(
        `DELETE FROM flowstate_entities WHERE ${SCOPED_ENTITY} AND id = $3`,
        [ownerUserId, name, id]
      );
      return rowCount > 0;
    },
  };
}
