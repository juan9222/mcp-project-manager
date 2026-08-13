import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { createTask, listTasks, updateTask } from "./db.js";

const priorityEnum = z.enum(["low", "medium", "high", "critical"]);
const statusEnum = z.enum(["todo", "in_progress", "done"]);

function jsonResult(data: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  };
}

export function createServer(): McpServer {
  const server = new McpServer({
    name: "project-manager",
    version: "1.0.0",
  });

  server.tool(
    "create_task",
    "Create a new task in the project tracker. Use this when the user wants to add, register, or track a new piece of work. Returns the created task including its assigned id.",
    {
      title: z.string().describe("Short title of the task"),
      description: z
        .string()
        .optional()
        .describe("Longer free-form description of the task"),
      priority: priorityEnum.describe("Priority of the task"),
    },
    async ({ title, description, priority }) => {
      const task = createTask(title, description ?? "", priority);
      return jsonResult(task);
    }
  );

  server.tool(
    "list_tasks",
    "List tasks in the project tracker, newest first. Both filters are optional: filter by status (todo, in_progress, done) and/or by priority (low, medium, high, critical). Call with no arguments to list every task.",
    {
      status: statusEnum.optional().describe("Only return tasks with this status"),
      priority: priorityEnum
        .optional()
        .describe("Only return tasks with this priority"),
    },
    async ({ status, priority }) => {
      const tasks = listTasks(status, priority);
      return jsonResult({ count: tasks.length, tasks });
    }
  );

  server.tool(
    "update_task",
    "Update the status of an existing task by its numeric id (e.g. mark it in_progress or done). Returns the updated task, or an error if no task with that id exists.",
    {
      id: z.number().int().describe("Numeric id of the task to update"),
      status: statusEnum.describe("New status for the task"),
    },
    async ({ id, status }) => {
      const task = updateTask(id, status);
      if (!task) {
        return {
          content: [
            { type: "text" as const, text: `Task ${id} not found.` },
          ],
          isError: true,
        };
      }
      return jsonResult(task);
    }
  );

  return server;
}
