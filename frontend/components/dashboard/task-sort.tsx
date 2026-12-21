import type { TaskOrder } from "@/lib/task-sort";

const labels: Record<TaskOrder, string> = {
  default: "Default order",
  newest: "Created · Newest first",
  oldest: "Created · Oldest first",
  earliest: "Due date · Earliest first",
  latest: "Due date · Latest first",
  high: "Priority · High first",
  low: "Priority · Low first",
  az: "Title · A to Z",
  za: "Title · Z to A",
  open: "Status · To do first",
  done: "Status · Done first",
};

type Props = {
  withinDay?: boolean;
  order: TaskOrder;
  onChange: (order: TaskOrder) => void;
};

export function TaskSort({ order, onChange, withinDay }: Props) {
  return (
    <label className="flex min-h-11 w-full min-w-0 items-center gap-2 rounded-lg border border-slate-700 bg-[#121821] px-3 text-sm text-slate-100 focus-within:ring-2 focus-within:ring-teal-300 sm:w-auto">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4 shrink-0 text-teal-300"
      >
        <path d="M7 3v18m-4-4 4 4 4-4M17 21V3m-4 4 4-4 4 4" />
      </svg>
      <span className="sr-only">Sort tasks</span>
      <select
        value={order}
        onChange={(event) => onChange(event.target.value as TaskOrder)}
        className="min-w-0 flex-1 cursor-pointer bg-[#121821] py-2 focus-visible:outline-offset-1"
      >
        {Object.entries(labels)
          .filter(
            ([key]) => !withinDay || (key !== "earliest" && key !== "latest"),
          )
          .map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
      </select>
    </label>
  );
}
