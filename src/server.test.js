import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { seed, getGroup } from "./store.js";
import { app } from "./server.js";

let baseUrl;

beforeAll(async () => {
  await new Promise((resolve) => app.listen(0, "127.0.0.1", resolve));
  const { port } = app.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

afterAll(() => new Promise((resolve) => {
  app.closeAllConnections();
  app.close(resolve);
}));

beforeEach(() => {
  seed();
});

function restore(groupId, expenseId) {
  return fetch(`${baseUrl}/api/groups/${groupId}/expenses/${expenseId}/restore`, { method: "POST" });
}

describe("POST /api/groups/:id/expenses/:expenseId/restore", () => {
  it("[QP-QUIKSPL-4-1] Restoring a deleted expense returns it with deletedAt cleared and restoredAt set", async () => {
    const res = await restore("g1", "exp_4");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.id).toBe("exp_4");
    expect(body.deletedAt).toBeUndefined();
    expect(body.restoredAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(Math.abs(Date.now() - Date.parse(body.restoredAt))).toBeLessThan(60000);
  });

  it("[QP-QUIKSPL-4-4] Restoring an expense that is not deleted is rejected", async () => {
    const res = await restore("g1", "exp_1");
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("This expense is not deleted.");
    expect(body.field).toBe("id");
    const expense = getGroup("g1").expenses.find((e) => e.id === "exp_1");
    expect(expense.restoredAt).toBeUndefined();
  });

  it("[QP-QUIKSPL-4-5] Restoring an unknown expense id is rejected", async () => {
    const res = await restore("g1", "exp_999");
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("Expense not found.");
    expect(body.field).toBe("id");
  });
});
