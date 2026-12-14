const path = require("node:path");
const { createApp, text, HttpError } = require("./http.cjs");
const { computeStats } = require("./stats.cjs");
function buildServer({
  database = path.join(__dirname, "../.data/demo.sqlite"),
} = {}) {
  return createApp({
    workspace: require("./workspace.cjs"),
    root: path.join(__dirname, "../public"),
    database,
    // Account-scoped board analytics: status/priority mix, overdue and
    // due-today counts, completion rate, and a per-team breakdown.
    extraRoute(req, res, url, context) {
      if (url.pathname !== "/api/stats" || req.method !== "GET") return false;
      const user = context.requireUser();
      const today = new Date().toISOString().slice(0, 10);
      context.send(
        res,
        200,
        computeStats(context.rowsFor("tasks", user.id), today),
      );
      return true;
    },
    resources: {
      teams: {
        validate: (body) => ({ name: text(body.name, "Team name", 80) }),
      },
      tasks: {
        validate(body) {
          if (!["todo", "doing", "done"].includes(body.status || "todo"))
            throw new HttpError(400, "Choose a valid task status.");
          return {
            title: text(body.title, "Task title", 200),
            team: text(body.team, "Team name", 80),
            status: body.status || "todo",
          };
        },
      },
    },
  });
}
if (require.main === module) {
  const port = Number(process.env.PORT || 4000);
  // Loopback by default for local use; hosts such as Render set HOST=0.0.0.0.
  const host = process.env.HOST || "127.0.0.1";
  buildServer().listen(port, host, () =>
    console.log(`TeamPulse listening on ${host}:${port}`),
  );
}
module.exports = { buildServer };
