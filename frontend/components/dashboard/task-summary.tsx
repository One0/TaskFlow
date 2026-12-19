import type { TaskStatistics } from "@/lib/task-statistics";

export function TaskSummary({
  statistics,
  loading,
}: {
  statistics: TaskStatistics;
  loading: boolean;
}) {
  const { total, todo, inProgress, done, progress } = statistics;
  const stats = [
    { name: "Total tasks", value: total, color: "text-slate-100" },
    { name: "To do", value: todo, color: "text-sky-300" },
    { name: "In progress", value: inProgress, color: "text-indigo-300" },
    { name: "Completed", value: done, color: "text-emerald-300" },
  ];

  return (
    <>
      {" "}
      <section
        aria-label="Task statistics"
        className="grid grid-cols-2 gap-3 md:grid-cols-4"
      >
        {stats.map((stat) => (
          <div className="panel p-5" key={stat.name}>
            <p className="muted">{stat.name}</p>
            <p className={`mt-3 text-3xl font-bold tabular-nums ${stat.color}`}>
              {loading ? "—" : stat.value}
            </p>
          </div>
        ))}
      </section>
      <section className="panel mt-4 p-5" aria-label="Completion progress">
        <div className="mb-3 flex justify-between text-sm">
          <span className="font-semibold">Overall progress</span>
          <span className="text-indigo-300">{progress}%</span>
        </div>
        <progress
          className="h-2 w-full overflow-hidden rounded-full accent-indigo-400"
          value={progress}
          max={100}
          aria-label="Completed tasks"
        />
        <p className="mt-2 muted">
          {done} of {total} tasks completed
        </p>
      </section>
    </>
  );
}
