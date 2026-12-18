import { expect, test as base, type APIRequestContext } from "@playwright/test";
import type { Task, TaskInput } from "../../lib/tasks";

const apiPath = "/api/tasks";

export async function listTasks(request: APIRequestContext): Promise<Task[]> {
  const response = await request.get(apiPath);
  expect(response.status()).toBe(200);
  return response.json();
}

export async function seedTask(
  request: APIRequestContext,
  task: Pick<TaskInput, "title"> & Partial<TaskInput>,
): Promise<Task> {
  const response = await request.post(apiPath, { data: task });
  expect(response.status()).toBe(201);
  return response.json();
}

// A single worker owns the dedicated disposable server. Never reset a shared DB.
export const test = base.extend<{ cleanTasks: void }>({
  cleanTasks: [async ({ request }, use) => {
    for (const task of await listTasks(request)) {
      const response = await request.delete(`${apiPath}/${task.id}`);
      expect(response.status()).toBe(204);
    }
    await expect.poll(() => listTasks(request)).toEqual([]);
    await use();
  }, { auto: true }],
});

export { expect };
