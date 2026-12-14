const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { computeStats } = require("./stats.cjs");
const { buildServer } = require("./index.cjs");

const TODAY = "2026-12-14";
const tasks = [
  { title: "Ship API", team: "Backend", status: "done", priority: "high", dueDate: "2026-12-10" },
  { title: "Write docs", team: "Backend", status: "doing", priority: "normal", dueDate: "2026-12-14" },
  { title: "Fix login", team: "Frontend", status: "todo", priority: "high", dueDate: "2026-12-01" },
  { title: "Polish UI", team: "Frontend", status: "todo", priority: "low", dueDate: "" },
];

test("computeStats aggregates status, priority, overdue and teams", () => {
  const stats = computeStats(tasks, TODAY);
  assert.equal(stats.total, 4);
  assert.deepEqual(stats.byStatus, { todo: 2, doing: 1, done: 1 });
  assert.deepEqual(stats.byPriority, { low: 1, normal: 1, high: 2 });
  assert.equal(stats.open, 3);
  assert.equal(stats.overdue, 1); // done tasks never count as overdue
  assert.equal(stats.dueToday, 1);
  assert.equal(stats.highPriorityOpen, 1);
  assert.equal(stats.completionRate, 25);
  assert.deepEqual(
    stats.teams.map((team) => [team.team, team.total, team.done, team.overdue]),
    [
      ["Backend", 2, 1, 0],
      ["Frontend", 2, 0, 1],
    ],
  );
});

test("computeStats handles an empty board", () => {
  const stats = computeStats([], TODAY);
  assert.equal(stats.total, 0);
  assert.equal(stats.completionRate, 0);
  assert.deepEqual(stats.teams, []);
});

test("GET /api/stats requires sign-in and scopes to the account", async () => {
  const server = buildServer({ database: ":memory:" });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = "http://127.0.0.1:" + server.address().port;
  let cookie = "";
  const call = (route, method = "GET", body) =>
    fetch(url + route, {
      method,
      headers: { "Content-Type": "application/json", Cookie: cookie },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  try {
    assert.equal((await call("/api/stats")).status, 401);
    const signup = await call("/api/auth/register", "POST", {
      name: "Owner",
      email: "stats-owner@example.org",
      password: "correct horse battery staple",
    });
    assert.equal(signup.status, 201);
    cookie = signup.headers.get("set-cookie").split(";")[0];
    await call("/api/teams", "POST", { name: "Backend" });
    await call("/api/tasks", "POST", {
      title: "Ship API",
      team: "Backend",
      status: "done",
      priority: "high",
    });
    await call("/api/tasks", "POST", {
      title: "Write docs",
      team: "Backend",
      status: "todo",
      priority: "normal",
      dueDate: "2020-01-01",
    });
    const response = await call("/api/stats");
    assert.equal(response.status, 200);
    const stats = await response.json();
    assert.equal(stats.total, 2);
    assert.equal(stats.completionRate, 50);
    assert.equal(stats.overdue, 1);
    assert.equal(stats.teams[0].team, "Backend");
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
