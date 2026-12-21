import { priorities, statuses, type Task } from "./tasks";

export type TaskOrder =
  | "default"
  | "newest"
  | "oldest"
  | "earliest"
  | "latest"
  | "high"
  | "low"
  | "az"
  | "za"
  | "open"
  | "done";

let titles: Intl.Collator | undefined;

// Date.parse drops sub-millisecond precision. The API emits ISO seconds
// followed by an optional fractional part and a UTC offset.
function fraction(iso: string): number {
  return iso[19] === "." ? Number.parseFloat(iso.slice(19)) : 0;
}

function compare(
  a: Task,
  b: Task,
  order: Exclude<TaskOrder, "default">,
): number {
  switch (order) {
    case "newest":
    case "oldest": {
      const delta =
        Date.parse(a.created_at) - Date.parse(b.created_at) ||
        fraction(a.created_at) - fraction(b.created_at);
      return order === "oldest" ? delta : -delta;
    }
    case "earliest":
    case "latest": {
      if (a.due_date === null || b.due_date === null) {
        return Number(a.due_date === null) - Number(b.due_date === null);
      }
      // Canonical YYYY-MM-DD values sort chronologically without a time zone.
      const delta = a.due_date.localeCompare(b.due_date, "en");
      return order === "earliest" ? delta : -delta;
    }
    case "low":
    case "high": {
      const delta =
        priorities.indexOf(a.priority) - priorities.indexOf(b.priority);
      return order === "low" ? delta : -delta;
    }
    case "az":
    case "za": {
      titles ??= new Intl.Collator("en", {
        sensitivity: "base",
        numeric: true,
      });
      const delta = titles.compare(a.title, b.title);
      return order === "az" ? delta : -delta;
    }
    case "open":
    case "done": {
      const delta = statuses.indexOf(a.status) - statuses.indexOf(b.status);
      return order === "open" ? delta : -delta;
    }
  }
}

export function sortTasks(tasks: readonly Task[], order: TaskOrder): Task[] {
  const copy = [...tasks];
  if (order === "default") return copy;
  return copy.sort((a, b) => compare(a, b, order) || a.id - b.id);
}
