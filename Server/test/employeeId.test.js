import test from "node:test";
import assert from "node:assert/strict";
import { Employee } from "../model/Employee.model.js";
import { generateEmployeeId } from "../utils/employeeId.js";

const year = new Date().getFullYear();

const mockFindOne = (result) => {
  Employee.findOne = () => ({
    sort: () => ({
      select: () => ({
        lean: async () => result,
      }),
    }),
  });
};

test("generateEmployeeId starts the year sequence at 0001", async () => {
  mockFindOne(null);
  assert.equal(await generateEmployeeId(), `${year}-0001`);
});

test("generateEmployeeId increments the highest matching id", async () => {
  mockFindOne({ employeeId: `${year}-0042` });
  assert.equal(await generateEmployeeId(), `${year}-0043`);
});

test("generateEmployeeId ignores non-year-format ids and starts at 0001", async () => {
  mockFindOne({ employeeId: "2537" });
  assert.equal(await generateEmployeeId(), `${year}-0001`);
});

test("generateEmployeeId handles sequences past 9999 without truncation", async () => {
  mockFindOne({ employeeId: `${year}-9999` });
  assert.equal(await generateEmployeeId(), `${year}-10000`);
});
