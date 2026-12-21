import { capacityWeek, type DateChange } from "./date-plan";
import type { Task } from "./tasks";

export function balanceWeek(
  tasks: readonly Task[],
  start: string,
  limit: number,
  skipWeekends: boolean,
) {
  if (!Number.isSafeInteger(limit) || limit < 1)
    throw new RangeError("Invalid daily limit");
  const days = capacityWeek(tasks, [], start);
  const targets = days.filter(
    ({ date, before }) =>
      before < limit && (!skipWeekends || new Date(date).getUTCDay() % 6 !== 0),
  );
  const moves: DateChange[] = [];
  for (const source of days) {
    const queue = tasks
      .filter(
        (t) =>
          t.due_date === source.date &&
          t.status === "todo" &&
          t.priority !== "high",
      )
      .sort(
        (a, b) =>
          Number(a.priority === "medium") - Number(b.priority === "medium") ||
          a.id - b.id,
      );
    const distance = (date: string) =>
      Math.abs(Date.parse(date) - Date.parse(source.date));
    for (const task of queue) {
      if (source.after <= limit) break;
      const target = targets
        .filter((d) => d.after < limit)
        .sort(
          (a, b) =>
            distance(a.date) - distance(b.date) ||
            a.after - b.after ||
            a.date.localeCompare(b.date),
        )[0];
      if (!target) break;
      moves.push({ task, date: target.date });
      target.after++;
      source.after--;
    }
  }
  return { moves, destinations: targets.map((d) => d.date) };
}
