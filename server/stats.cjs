"use strict";

// Pure aggregation over one account's tasks. Kept separate from the HTTP
// layer so the numbers are unit-testable without a server or database.
function computeStats(tasks, today) {
  const byStatus = { todo: 0, doing: 0, done: 0 };
  const byPriority = { low: 0, normal: 0, high: 0 };
  const teams = new Map();
  let overdue = 0;
  let dueToday = 0;
  let highPriorityOpen = 0;

  for (const task of tasks) {
    const status = byStatus[task.status] === undefined ? "todo" : task.status;
    const priority =
      byPriority[task.priority] === undefined ? "normal" : task.priority;
    byStatus[status] += 1;
    byPriority[priority] += 1;

    const open = status !== "done";
    if (open && priority === "high") highPriorityOpen += 1;
    if (open && task.dueDate) {
      if (task.dueDate < today) overdue += 1;
      else if (task.dueDate === today) dueToday += 1;
    }

    const team = teams.get(task.team) || {
      team: task.team,
      total: 0,
      done: 0,
      overdue: 0,
    };
    team.total += 1;
    if (!open) team.done += 1;
    if (open && task.dueDate && task.dueDate < today) team.overdue += 1;
    teams.set(task.team, team);
  }

  const total = tasks.length;
  return {
    total,
    byStatus,
    byPriority,
    open: byStatus.todo + byStatus.doing,
    overdue,
    dueToday,
    highPriorityOpen,
    completionRate:
      total === 0 ? 0 : Math.round((byStatus.done / total) * 1000) / 10,
    teams: [...teams.values()]
      .map((team) => ({
        ...team,
        completionRate:
          team.total === 0
            ? 0
            : Math.round((team.done / team.total) * 1000) / 10,
      }))
      .sort((a, b) => b.total - a.total || a.team.localeCompare(b.team)),
  };
}

module.exports = { computeStats };
