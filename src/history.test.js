import { describe, it, expect } from "vitest";
import { addExpense, createGroup, deleteExpense } from "./ledger.js";
import { listExpenses, MAX_PAGE_SIZE } from "./history.js";
import { app } from "./server.js";
import { addGroup } from "./store.js";

function group() {
  const g = createGroup("g", "Test", [
    { id: "u1", name: "A" },
    { id: "u2", name: "B" },
    { id: "u3", name: "C" },
  ]);
  const add = (description, createdAt, extra = {}) =>
    addExpense(g, { description, amountMinor: 100, paidBy: "u1", participants: ["u1", "u2"], category: "food", createdAt, ...extra });
  add("First", "2026-10-01T09:00:00.000Z");
  add("Second", "2026-10-02T09:00:00.000Z", { category: "travel" });
  add("Third", "2026-10-03T09:00:00.000Z", { paidBy: "u3", participants: ["u3"] });
  return g;
}

describe("listExpenses", () => {
  it("lists newest first with the total", () => {
    const result = listExpenses(group());
    expect(result.items.map((e) => e.description)).toEqual(["Third", "Second", "First"]);
    expect(result.total).toBe(3);
    expect(result.page).toBe(1);
    expect(result.hasMore).toBe(false);
  });

  it("leaves out deleted expenses", () => {
    const g = group();
    deleteExpense(g, "exp_2");
    expect(listExpenses(g).items.map((e) => e.description)).toEqual(["Third", "First"]);
  });

  it("filters to a member who paid or took part", () => {
    const result = listExpenses(group(), { memberId: "u2" });
    expect(result.items.map((e) => e.description)).toEqual(["Second", "First"]);
  });

  it("filters by category", () => {
    expect(listExpenses(group(), { category: "travel" }).items.map((e) => e.description)).toEqual(["Second"]);
  });

  it("filters from a moment, inclusive", () => {
    const result = listExpenses(group(), { from: "2026-10-02T09:00:00.000Z" });
    expect(result.items.map((e) => e.description)).toEqual(["Third", "Second"]);
  });

  it("filters up to a full timestamp, inclusive", () => {
    const result = listExpenses(group(), { to: "2026-10-02T09:00:00.000Z" });
    expect(result.items.map((e) => e.description)).toEqual(["Second", "First"]);
  });

  it("combines filters", () => {
    const result = listExpenses(group(), { memberId: "u1", category: "food", from: "2026-10-01T00:00:00.000Z" });
    expect(result.items.map((e) => e.description)).toEqual(["First"]);
  });

  it("clamps the page size and page number to sensible values", () => {
    const result = listExpenses(group(), { page: -4, pageSize: 100000 });
    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(MAX_PAGE_SIZE);
  });

  it("falls back to a page size of 10", () => {
    expect(listExpenses(group()).pageSize).toBe(10);
  });
});

describe("listExpenses paging", () => {
  const DAYS = ["01", "02", "03", "04", "05"];

  function paidGroup(days) {
    const g = createGroup("p", "Paging", [
      { id: "u1", name: "A" },
      { id: "u2", name: "B" },
    ]);
    for (const day of days) {
      addExpense(g, {
        description: `Oct ${day}`,
        amountMinor: 100,
        paidBy: "u1",
        participants: ["u1", "u2"],
        category: "food",
        createdAt: `2026-10-${day}T09:00:00.000Z`,
      });
    }
    return g;
  }

  async function getExpensesPage(groupId, query) {
    await new Promise((resolve) => app.listen(0, "127.0.0.1", resolve));
    try {
      const { port } = app.address();
      const res = await fetch(`http://127.0.0.1:${port}/api/groups/${groupId}/expenses?${query}`);
      return { status: res.status, body: await res.json() };
    } finally {
      await new Promise((resolve) => app.close(resolve));
    }
  }

  it("[QP-QPPILOT-1-1] returns only the two newest expenses on page 1 of a five-expense history", () => {
    const result = listExpenses(paidGroup(DAYS), { page: 1, pageSize: 2 });
    expect(result.items.map((e) => e.description)).toEqual(["Oct 05", "Oct 04"]);
  });

  it("[QP-QPPILOT-1-2] returns the next two expenses on page 2 with hasMore true", () => {
    const result = listExpenses(paidGroup(DAYS), { page: 2, pageSize: 2 });
    expect(result.items.map((e) => e.description)).toEqual(["Oct 03", "Oct 02"]);
    expect(result.hasMore).toBe(true);
  });

  it("[QP-QPPILOT-1-3] returns only the oldest expense on page 3 with hasMore false", () => {
    const result = listExpenses(paidGroup(DAYS), { page: 3, pageSize: 2 });
    expect(result.items.map((e) => e.description)).toEqual(["Oct 01"]);
    expect(result.hasMore).toBe(false);
  });

  it("[QP-QPPILOT-1-4] no expense appears on more than one page across the three pages", () => {
    const g = paidGroup(DAYS);
    const pages = [1, 2, 3].map((page) => listExpenses(g, { page, pageSize: 2 }).items.map((e) => e.description));
    expect(pages.map((p) => p.length)).toEqual([2, 2, 1]);
    const all = pages.flat();
    expect(new Set(all).size).toBe(5);
    expect([...all].sort()).toEqual(["Oct 01", "Oct 02", "Oct 03", "Oct 04", "Oct 05"]);
  });

  it("[QP-QPPILOT-1-5] returns every expense in one page when the whole history fits", () => {
    const result = listExpenses(paidGroup(["01", "02", "03"]), { page: 1, pageSize: 10 });
    expect(result.items.map((e) => e.description)).toEqual(["Oct 03", "Oct 02", "Oct 01"]);
    expect(result.hasMore).toBe(false);
  });

  it("[QP-QPPILOT-1-6] gives the same first page through the group expenses endpoint", async () => {
    const created = addGroup("Paging", ["A", "B"]);
    for (const day of DAYS) {
      addExpense(created, {
        description: `Oct ${day}`,
        amountMinor: 100,
        paidBy: "m1",
        participants: ["m1", "m2"],
        category: "food",
        createdAt: `2026-10-${day}T09:00:00.000Z`,
      });
    }
    const { status, body } = await getExpensesPage(created.id, "page=1&pageSize=2");
    expect(status).toBe(200);
    expect(body.items.map((e) => e.description)).toEqual(["Oct 05", "Oct 04"]);
  });
});
