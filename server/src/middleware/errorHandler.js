export function errorHandler(err, _req, res, _next) {
  console.error(err);

  if (err.name === "ValidationError") {
    return res.status(400).json({ error: err.message });
  }
  if (err.code === "22P02") {
    return res.status(400).json({ error: "Invalid id" });
  }
  if (err.code === "23505") {
    return res.status(409).json({ error: "Already exists" });
  }

  res.status(err.status || 500).json({ error: err.message || "Server error" });
}

export function notFoundHandler(_req, res) {
  res.status(404).json({ error: "Not found" });
}
