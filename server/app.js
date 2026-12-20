import express from "express";
import { Check, record, text, states } from "./model.js";
export const app = express();
app.use(express.json({ limit: "16kb" }));
const route = (fn) => (req, res, next) => fn(req, res).catch(next);
app.get(
  "/api/checks",
  route(async (req, res) => {
    res.json(await Check.find().sort({ updatedAt: -1 }).lean());
  }),
);
app.post(
  "/api/checks",
  route(async (req, res) => {
    const suite = text(req.body?.suite, 48),
      name = text(req.body.name, 100);
    const key = JSON.stringify([suite.toLowerCase(), name.toLowerCase()]);
    const check = new Check({ suite, name, key });
    record(check, req.body);
    res.status(201).json(await check.save());
  }),
);
app.param("id", (req, res, next, id) => {
  if (!/^[a-f0-9]{24}$/i.test(id))
    return res.status(400).json({ error: "Invalid test ID." });
  Check.findById(id)
    .then((check) => {
      if (!check) return res.status(404).json({ error: "Test not found." });
      if (req.body?.version !== check.__v)
        return res
          .status(409)
          .json({ error: "Test changed. Refresh before saving." });
      req.check = check;
      next();
    })
    .catch(next);
});
app.post(
  "/api/checks/:id/runs",
  route(async (req, res) => {
    record(req.check, req.body);
    res.status(201).json(await req.check.save());
  }),
);
app.patch(
  "/api/checks/:id",
  route(async (req, res) => {
    const {
      status = req.check.status,
      owner = req.check.owner,
      note = req.check.note,
    } = req.body;
    if (!states.includes(status))
      return res.status(400).json({ error: "Unknown status." });
    Object.assign(req.check, {
      status,
      owner: text(owner, 40, true),
      note: text(note, 500, true),
    });
    res.json(await req.check.save());
  }),
);
app.use("/api", (req, res) =>
  res.status(404).json({ error: "Unknown endpoint." }),
);
app.use(express.static("dist"));
app.use((err, req, res, next) => {
  if (err.code === 11000)
    return res
      .status(409)
      .json({ error: "Test already exists. Open it to log another run." });
  if (err.name === "VersionError")
    return res
      .status(409)
      .json({ error: "Test changed. Refresh before saving." });
  if (err.type === "entity.parse.failed")
    return res.status(400).json({ error: "Invalid JSON." });
  if (err.status === 413)
    return res.status(413).json({ error: "Request too large." });
  if (err.status === 400 || err.status === 409)
    return res.status(err.status).json({ error: err.message });
  res.status(500).json({ error: "Storage unavailable. Try again." });
});
