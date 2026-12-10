import { Employee } from "../model/Employee.model.js";

const YEAR_REGEX = /^\d{4}-/;

export const generateEmployeeId = async () => {
  const year = new Date().getFullYear();
  const last = await Employee.findOne({ employeeId: { $regex: `^${year}-` } })
    .sort({ employeeId: -1 })
    .select("employeeId")
    .lean();

  let seq = 0;
  if (last?.employeeId && YEAR_REGEX.test(String(last.employeeId))) {
    const m = /^(\d+)$/.exec(String(last.employeeId).slice(5));
    if (m) seq = parseInt(m[1], 10);
  }
  return `${year}-${String(seq + 1).padStart(4, "0")}`;
};
