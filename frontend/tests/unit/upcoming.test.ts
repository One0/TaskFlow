import { expect, it } from "vitest";
import { upcomingDays } from "@/lib/upcoming";
import { groupTasks } from "@/lib/workspace";
import { sortTasks } from "@/lib/task-sort";
import { createTaskFixture as task } from "../fixtures/tasks";

const today = "2027-12-31";
const near = task({ id: 8, title: "Zulu", due_date: "2028-01-01" });
const same = task({
  id: 3,
  title: "Alpha",
  due_date: near.due_date,
  status: "in_progress",
});
const far = task({ id: 2, title: "Beta", due_date: "2028-02-29" });
it("retains the input order within each day, even for interleaved dates", () => {
  const rows = Object.freeze([near, far, same, task({ due_date: null })]);
  expect(upcomingDays(rows)).toEqual([
    { date: "2028-01-01", tasks: [near, same] },
    { date: "2028-02-29", tasks: [far] },
  ]);
  expect(upcomingDays([])).toEqual([]);
});
it("groups only future open tasks and never reverses dates for descending sorts", () => {
  const { Upcoming } = groupTasks(
    [
      far,
      same,
      near,
      task({ due_date: today }),
      task({ due_date: "2027-12-30" }),
      task({ due_date: null }),
      task({ due_date: far.due_date, status: "done" }),
    ],
    today,
  );
  expect(upcomingDays(sortTasks(Upcoming, "za"))).toEqual([
    { date: "2028-01-01", tasks: [near, same] },
    { date: "2028-02-29", tasks: [far] },
  ]);
});
