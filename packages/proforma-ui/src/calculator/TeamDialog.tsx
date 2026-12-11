import * as React from "react";
import { Plus, Trash2, Users } from "lucide-react";
import {
  employeeAnnualCost,
  fmtUSD,
  newEmployee,
  ROLE_OPTIONS,
  type Calc,
  type Employee,
  type PaySource,
  type Role,
} from "@htl/proforma-core";
import {
  Button,
  Callout,
  Card,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  Input,
  MoneyInput,
  Select,
} from "../primitives";

const PAY_SOURCES: { value: PaySource; label: string }[] = [
  { value: "Broker", label: "Broker" },
  { value: "HTL", label: "Hometown Lending" },
];

export interface TeamDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employees: Employee[];
  calc: Calc;
  onAdd: (employee: Omit<Employee, "id">) => void;
  onUpdate: (id: string, patch: Partial<Employee>) => void;
  onRemove: (id: string) => void;
}

function EmployeeRow({ e, calc, onUpdate, onRemove }: { e: Employee; calc: Calc; onUpdate: TeamDialogProps["onUpdate"]; onRemove: TeamDialogProps["onRemove"] }) {
  const processor = e.role === "Processor";
  const cost = employeeAnnualCost(e, calc);
  return (
    <Card variant="subtle" padding="sm" className="pf-flex pf-flex-col pf-gap-3">
      <div className="pf-flex pf-items-start pf-justify-between pf-gap-3">
        <div className="pf-min-w-0">
          <p className="pf-text-xs pf-font-semibold pf-uppercase pf-tracking-[0.08em] pf-text-ink-subtle">{e.role}</p>
          <p className="pf-text-lg pf-font-semibold pf-tabular-nums pf-text-ink">{fmtUSD(cost.total)}<span className="pf-text-xs pf-font-normal pf-text-ink-subtle"> / year</span></p>
          <p className="pf-text-xs pf-text-ink-subtle">
            {fmtUSD(cost.salary)} salary ({e.salarySource === "HTL" ? "Hometown-paid" : "broker-paid"}) + {fmtUSD(cost.bonuses)} per-file bonuses
          </p>
        </div>
        <Button variant="ghost" size="icon" aria-label={`Remove ${e.name || e.role}`} onClick={() => onRemove(e.id)} className="pf-text-danger hover:pf-bg-danger-soft">
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
      <div className="pf-grid pf-gap-3 sm:pf-grid-cols-2 lg:pf-grid-cols-4">
        <Field label="Name">
          <Input value={e.name} onChange={ev => onUpdate(e.id, { name: ev.target.value })} placeholder="Name" />
        </Field>
        <Field label={processor ? "Salary (Hometown-paid)" : "Annual salary"}>
          <MoneyInput value={e.salary} onChange={v => onUpdate(e.id, { salary: v })} />
        </Field>
        {processor ? (
          <>
            <Field label="QM bonus / file">
              <MoneyInput value={e.qmBonus} onChange={v => onUpdate(e.id, { qmBonus: v })} />
            </Field>
            <Field label="Non-QM bonus / file">
              <MoneyInput value={e.nonQmBonus} onChange={v => onUpdate(e.id, { nonQmBonus: v })} />
            </Field>
          </>
        ) : (
          <>
            <Field label="Salary paid by">
              <Select options={PAY_SOURCES} value={e.salarySource} onValueChange={v => onUpdate(e.id, { salarySource: v as PaySource })} />
            </Field>
            <Field label="Broker-paid bonus / file">
              <MoneyInput value={e.extraBonus} onChange={v => onUpdate(e.id, { extraBonus: v })} />
            </Field>
          </>
        )}
      </div>
    </Card>
  );
}

function AddEmployeeForm({ onAdd }: { onAdd: TeamDialogProps["onAdd"] }) {
  const [draft, setDraft] = React.useState<Omit<Employee, "id">>(() => newEmployee("Processor"));
  const processor = draft.role === "Processor";
  const set = (patch: Partial<Omit<Employee, "id">>) => setDraft(d => ({ ...d, ...patch }));
  const submit = () => {
    onAdd(draft);
    setDraft(newEmployee("Processor"));
  };
  return (
    <form
      className="pf-flex pf-flex-col pf-gap-3"
      onSubmit={e => {
        e.preventDefault();
        submit();
      }}
    >
      <p className="pf-text-sm pf-font-medium pf-text-ink">Add a team member</p>
      <div className="pf-grid pf-gap-3 sm:pf-grid-cols-2 lg:pf-grid-cols-4">
        <Field label="Role">
          <Select
            options={ROLE_OPTIONS.map(r => ({ value: r, label: r }))}
            value={String(draft.role)}
            onValueChange={v => setDraft({ ...newEmployee(v as Role), name: draft.name })}
          />
        </Field>
        <Field label="Name">
          <Input value={draft.name} onChange={e => set({ name: e.target.value })} placeholder="Name" />
        </Field>
        <Field label={processor ? "Salary (Hometown-paid)" : "Annual salary"}>
          <MoneyInput value={draft.salary} onChange={v => set({ salary: v })} />
        </Field>
        {processor ? (
          <Field label="QM bonus / file">
            <MoneyInput value={draft.qmBonus} onChange={v => set({ qmBonus: v })} />
          </Field>
        ) : (
          <Field label="Salary paid by">
            <Select options={PAY_SOURCES} value={draft.salarySource} onValueChange={v => set({ salarySource: v as PaySource })} />
          </Field>
        )}
        {processor ? (
          <Field label="Non-QM bonus / file">
            <MoneyInput value={draft.nonQmBonus} onChange={v => set({ nonQmBonus: v })} />
          </Field>
        ) : (
          <Field label="Broker-paid bonus / file">
            <MoneyInput value={draft.extraBonus} onChange={v => set({ extraBonus: v })} />
          </Field>
        )}
      </div>
      <p className="pf-text-xs pf-text-ink-subtle">
        {processor
          ? "Processor salaries and per-file bonuses are paid by Hometown Lending."
          : `The broker pays this per-file bonus for each ${draft.role}; it comes out of the loan officer's comp.`}
      </p>
      <div>
        <Button type="submit" variant="secondary" size="sm">
          <Plus aria-hidden="true" /> Add {String(draft.role).toLowerCase()}
        </Button>
      </div>
    </form>
  );
}

/**
 * The one place a team is built: processors (Hometown-paid) and assistants or
 * partners (broker-paid). The pro forma reports payroll everywhere once
 * somebody is here; the inputs live only in this dialog.
 */
export function TeamDialog({ open, onOpenChange, employees, calc, onAdd, onUpdate, onRemove }: TeamDialogProps) {
  const payroll = employees.reduce((sum, e) => sum + employeeAnnualCost(e, calc).total, 0);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg" className="pf-max-h-[90vh] pf-overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="pf-flex pf-items-center pf-gap-2">
            <Users className="pf-size-5 pf-text-accent" aria-hidden="true" /> Team and payroll
          </DialogTitle>
          <DialogDescription>
            Processor pay comes from Hometown Lending. Assistants and loan partners are paid by the broker, and their per-file bonus is deducted from
            the loan officer's comp.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="pf-gap-5">
          {employees.length === 0 ? (
            <Callout tone="neutral" icon={null}>No team members yet. Add the first one below.</Callout>
          ) : (
            <div className="pf-flex pf-flex-col pf-gap-3">
              {employees.map(e => (
                <EmployeeRow key={e.id} e={e} calc={calc} onUpdate={onUpdate} onRemove={onRemove} />
              ))}
              <p className="pf-text-sm pf-text-ink-muted">
                Team payroll for the period: <span className="pf-font-semibold pf-tabular-nums pf-text-ink">{fmtUSD(payroll)}</span>
              </p>
            </div>
          )}
          <AddEmployeeForm onAdd={onAdd} />
        </DialogBody>
        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export interface TeamCardProps {
  employees: Employee[];
  calc: Calc;
  onEdit: () => void;
  className?: string;
}

/** The on-page summary: how many, what they cost, and the button to the editor. */
export function TeamCard({ employees, calc, onEdit, className }: TeamCardProps) {
  const payroll = employees.reduce((sum, e) => sum + employeeAnnualCost(e, calc).total, 0);
  const n = employees.length;
  return (
    <Card as="section" aria-labelledby="pf-team-h" className={className}>
      <div className="pf-flex pf-flex-wrap pf-items-center pf-justify-between pf-gap-3">
        <div className="pf-flex pf-min-w-0 pf-flex-col pf-gap-1">
          <p className="pf-text-2xs pf-font-semibold pf-uppercase pf-tracking-[0.1em] pf-text-ink-subtle">Team and payroll</p>
          <h3 id="pf-team-h" className="pf-font-display pf-text-lg pf-font-semibold pf-leading-tight pf-text-primary">
            {n === 0 ? "No team on payroll" : `${n} on payroll · ${fmtUSD(payroll)} a year`}
          </h3>
          <p className="pf-text-sm pf-text-ink-muted">
            {n === 0
              ? "A solo pro forma. Add processors, assistants or partners and their cost flows through the numbers."
              : "Payroll is already netted out of the comparison and the after-payroll column."}
          </p>
        </div>
        <Button variant="secondary" onClick={onEdit}>
          <Users aria-hidden="true" /> {n === 0 ? "Add team" : "Edit team"}
        </Button>
      </div>
    </Card>
  );
}
