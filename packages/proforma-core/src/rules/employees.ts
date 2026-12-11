// Team members: what a new one starts with, and what one costs for the year.
// The defaults are the owner's standing offer (processors are HTL-paid at the
// published salary and per-file bonus; assistants and partners are broker-paid
// with a per-file bonus the broker owes), so a form never invents them.

import {
  LOA_EXTRA_BONUS, LOAN_PARTNER_EXTRA_BONUS, PROCESSOR_DEFAULTS,
  type Calc, type Employee, type Role,
} from "../engine/proforma";

export const newEmployee = (role: Role = "Processor"): Omit<Employee, "id"> => {
  if (role === "Processor") {
    return { name: "", role, ...PROCESSOR_DEFAULTS };
  }
  return {
    name: "",
    role,
    salary: 0,
    salarySource: "Broker",
    qmBonus: 0,
    nonQmBonus: 0,
    bonusSource: "Broker",
    extraBonus: role === "Loan Officer Assistant" ? LOA_EXTRA_BONUS : role === "Loan Partner" ? LOAN_PARTNER_EXTRA_BONUS : 0,
  };
};

export interface EmployeeCost {
  salary: number;
  /** Per-file bonuses for the period: QM/Non-QM for a processor, the flat
   *  broker-paid bonus on every file for anyone else. */
  bonuses: number;
  total: number;
}

export const employeeAnnualCost = (e: Pick<Employee, "role" | "salary" | "qmBonus" | "nonQmBonus" | "extraBonus">, c: Calc): EmployeeCost => {
  const qm = c.totals.qmFiles;
  const nonQm = c.totals.nonQmFiles;
  const bonuses = e.role === "Processor"
    ? qm * (e.qmBonus || 0) + nonQm * (e.nonQmBonus || 0)
    : (e.extraBonus || 0) * (qm + nonQm);
  const salary = e.salary || 0;
  return { salary, bonuses, total: salary + bonuses };
};
