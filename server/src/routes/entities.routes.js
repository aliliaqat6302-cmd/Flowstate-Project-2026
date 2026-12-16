import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { ENTITIES } from "../models/entities.js";

const router = Router();
router.use(requireAuth);

function getModel(name) {
  return Object.hasOwn(ENTITIES, name) ? ENTITIES[name] : null;
}

const MAX_LIMIT = 1000;
const DEFAULT_LIMIT = 100;

function clampLimit(value) {
  const n = parseInt(value, 10);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_LIMIT;
  return Math.min(n, MAX_LIMIT);
}

// Fields the client is never allowed to set/overwrite directly.
function sanitizeBody(body) {
  const clean = { ...(body || {}) };
  delete clean.id;
  delete clean._id;
  delete clean.ownerUserId;
  delete clean.created_date;
  delete clean.updated_date;
  return clean;
}

// GET /api/entities/:entity?sort=-created_date&limit=100
router.get("/:entity", async (req, res, next) => {
  try {
    const Model = getModel(req.params.entity);
    if (!Model) return res.status(404).json({ error: `Unknown entity: ${req.params.entity}` });

    const sort = req.query.sort || "-created_date";
    const limit = clampLimit(req.query.limit);

    const docs = await Model.list(req.user.id, { sort, limit });
    res.json(docs);
  } catch (err) {
    next(err);
  }
});

// POST /api/entities/:entity/filter { query, sort, limit }
// Equivalent to the SDK's `Entity.filter(query, sort, limit)`.
router.post("/:entity/filter", async (req, res, next) => {
  try {
    const Model = getModel(req.params.entity);
    if (!Model) return res.status(404).json({ error: `Unknown entity: ${req.params.entity}` });

    const { query = {}, sort = "-created_date", limit } = req.body || {};
    const safeQuery = sanitizeBody(query);

    const docs = await Model.list(req.user.id, { filter: safeQuery, sort, limit: clampLimit(limit) });
    res.json(docs);
  } catch (err) {
    next(err);
  }
});

// GET /api/entities/:entity/:id
router.get("/:entity/:id", async (req, res, next) => {
  try {
    const Model = getModel(req.params.entity);
    if (!Model) return res.status(404).json({ error: `Unknown entity: ${req.params.entity}` });

    const doc = await Model.get(req.user.id, req.params.id);
    if (!doc) return res.status(404).json({ error: "Not found" });
    res.json(doc);
  } catch (err) {
    next(err);
  }
});

// POST /api/entities/:entity
router.post("/:entity", async (req, res, next) => {
  try {
    const Model = getModel(req.params.entity);
    if (!Model) return res.status(404).json({ error: `Unknown entity: ${req.params.entity}` });

    const doc = await Model.create({ ...sanitizeBody(req.body), ownerUserId: req.user.id });
    res.status(201).json(doc);
  } catch (err) {
    next(err);
  }
});

// PUT /api/entities/:entity/:id
router.put("/:entity/:id", async (req, res, next) => {
  try {
    const Model = getModel(req.params.entity);
    if (!Model) return res.status(404).json({ error: `Unknown entity: ${req.params.entity}` });

    const doc = await Model.update(req.user.id, req.params.id, sanitizeBody(req.body));
    if (!doc) return res.status(404).json({ error: "Not found" });
    res.json(doc);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/entities/:entity/:id
router.delete("/:entity/:id", async (req, res, next) => {
  try {
    const Model = getModel(req.params.entity);
    if (!Model) return res.status(404).json({ error: `Unknown entity: ${req.params.entity}` });

    const deleted = await Model.remove(req.user.id, req.params.id);
    if (!deleted) return res.status(404).json({ error: "Not found" });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
