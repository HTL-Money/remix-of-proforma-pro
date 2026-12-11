import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cn } from "./cn";
import { PfRoot } from "./PfRoot";
import {
  Button,
  Callout,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Disclosure,
  Field,
  Input,
  MoneyInput,
  Segmented,
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "./primitives";

afterEach(cleanup);

describe("cn", () => {
  it("merges prefixed utilities so the last one wins", () => {
    expect(cn("pf-p-2", "pf-p-4")).toBe("pf-p-4");
    expect(cn("pf-text-ink", false, undefined, "pf-text-primary")).toBe("pf-text-primary");
    expect(cn("pf-flex", "pf-items-center")).toBe("pf-flex pf-items-center");
  });
});

describe("Button", () => {
  it("defaults to type=button so it never submits a host form by accident", () => {
    render(<Button>Go</Button>);
    expect(screen.getByRole("button", { name: "Go" }).getAttribute("type")).toBe("button");
  });

  it("loading sets aria-busy, disables, and shows a spinner while keeping the label", () => {
    render(<Button loading>Sending</Button>);
    const b = screen.getByRole("button", { name: /Sending/ });
    expect(b.getAttribute("aria-busy")).toBe("true");
    expect((b as HTMLButtonElement).disabled).toBe(true);
    expect(within(b).getByRole("status")).toBeTruthy();
    expect(b.textContent).toContain("Sending");
  });

  it("asChild puts the classes on the child element", () => {
    render(
      <Button asChild variant="accent">
        <a href="/x">Open</a>
      </Button>,
    );
    const a = screen.getByRole("link", { name: "Open" });
    expect(a.className).toContain("pf-bg-accent");
    expect(a.getAttribute("type")).toBeNull();
  });
});

describe("Input", () => {
  it("wraps itself only when it has an adornment, and pads for it", () => {
    const { rerender, container } = render(<Input aria-label="plain" />);
    expect(container.firstElementChild?.tagName).toBe("INPUT");
    rerender(<Input aria-label="money" leading="$" align="right" />);
    expect(container.firstElementChild?.tagName).toBe("DIV");
    const input = screen.getByLabelText("money");
    expect(input.className).toContain("pf-pl-9");
    expect(input.className).toContain("pf-text-right");
  });

  it("invalid sets aria-invalid", () => {
    render(<Input aria-label="bps" invalid />);
    expect(screen.getByLabelText("bps").getAttribute("aria-invalid")).toBe("true");
  });
});

describe("MoneyInput", () => {
  it("shows the value with separators, edits as raw digits, and commits shorthand on blur", () => {
    const onChange = vi.fn();
    render(<MoneyInput aria-label="Volume" value={48_000_000} onChange={onChange} />);
    const input = screen.getByLabelText("Volume") as HTMLInputElement;
    expect(input.value).toBe("48,000,000");
    fireEvent.focus(input);
    expect(input.value).toBe("48000000");
    fireEvent.change(input, { target: { value: "52m" } });
    expect(onChange).not.toHaveBeenCalled(); // nothing mid-keystroke
    fireEvent.blur(input);
    expect(onChange).toHaveBeenCalledWith(52_000_000);
  });

  it("Enter commits, Escape cancels, and an unchanged value does not fire", () => {
    const onChange = vi.fn();
    render(<MoneyInput aria-label="Volume" value={1_000} onChange={onChange} />);
    const input = screen.getByLabelText("Volume") as HTMLInputElement;
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "2k" } });
    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenCalledWith(2_000);
    onChange.mockClear();

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "9k" } });
    fireEvent.keyDown(input, { key: "Escape" });
    fireEvent.blur(input);
    expect(onChange).not.toHaveBeenCalled();
    expect(input.value).toBe("1,000");

    fireEvent.focus(input);
    fireEvent.blur(input);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("zero shows as an empty field", () => {
    render(<MoneyInput aria-label="Salary" value={0} onChange={() => {}} />);
    expect((screen.getByLabelText("Salary") as HTMLInputElement).value).toBe("");
  });
});

describe("Field", () => {
  it("points the label at the control and describes it with the hint", () => {
    render(
      <Field label="NMLS" hint="Digits only">
        <Input />
      </Field>,
    );
    const input = screen.getByLabelText("NMLS");
    const hintId = input.getAttribute("aria-describedby");
    expect(hintId).toBeTruthy();
    expect(document.getElementById(hintId!)?.textContent).toBe("Digits only");
    expect(input.getAttribute("aria-invalid")).toBeNull();
  });

  it("an error replaces the hint, marks the control invalid and is announced", () => {
    render(
      <Field label="BPS" hint="Three digits" error="Enter 3 digits">
        <Input />
      </Field>,
    );
    const input = screen.getByLabelText("BPS");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe("Enter 3 digits");
    expect(input.getAttribute("aria-describedby")).toBe(alert.id);
    expect(screen.queryByText("Three digits")).toBeNull();
  });
});

describe("Segmented", () => {
  it("lights the value, changes on click, and never empties", () => {
    const onChange = vi.fn();
    render(
      <Segmented
        aria-label="Range"
        value="12"
        onValueChange={onChange}
        options={[
          { value: "6", label: "6 mo" },
          { value: "12", label: "12 mo" },
        ]}
      />,
    );
    const twelve = screen.getByRole("radio", { name: "12 mo" });
    expect(twelve.getAttribute("data-state")).toBe("on");
    fireEvent.click(screen.getByRole("radio", { name: "6 mo" }));
    expect(onChange).toHaveBeenCalledWith("6");
    onChange.mockClear();
    fireEvent.click(twelve);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("Dialog", () => {
  it("opens from its trigger, is labelled by its title, and carries the root class", () => {
    render(
      <PfRoot>
        <Dialog>
          <DialogTrigger asChild>
            <Button>Send recap…</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogTitle>Send the recap</DialogTitle>
            <DialogDescription>Nothing is sent until you confirm.</DialogDescription>
          </DialogContent>
        </Dialog>
      </PfRoot>,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Send recap…" }));
    const dialog = screen.getByRole("dialog", { name: "Send the recap" });
    expect(dialog.className).toContain("pf-root");
    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("Disclosure", () => {
  it("is a heading with a button that folds the body; the action stays outside the trigger", () => {
    const onToggle = vi.fn();
    render(
      <Disclosure title="Compensation" action={<button type="button">Reset</button>} onOpenChange={onToggle}>
        <p>Body</p>
      </Disclosure>,
    );
    const trigger = screen.getByRole("button", { name: "Compensation" });
    expect(trigger.closest("h3")).not.toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("Body")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(onToggle).not.toHaveBeenCalled();
    fireEvent.click(trigger);
    expect(onToggle).toHaveBeenCalledWith(false);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("Body")).toBeNull();
  });
});

describe("Table and Callout", () => {
  it("numeric cells right-align with tabular figures", () => {
    render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Volume</TableCell>
            <TableCell numeric>$48,000,000</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    const cell = screen.getByText("$48,000,000");
    expect(cell.className).toContain("pf-text-right");
    expect(cell.className).toContain("pf-tabular-nums");
    expect(screen.getByText("Volume").className).not.toContain("pf-text-right");
  });

  it("a danger callout is an alert; an info callout is not", () => {
    render(
      <>
        <Callout tone="danger">Lookup failed</Callout>
        <Callout tone="info">Working locally</Callout>
      </>,
    );
    expect(screen.getByRole("alert").textContent).toContain("Lookup failed");
    expect(screen.getByText("Working locally").closest("[role]")).toBeNull();
  });
});

describe("PfRoot", () => {
  it("scopes the reset", () => {
    const { container } = render(<PfRoot>x</PfRoot>);
    expect(container.firstElementChild!.className).toContain("pf-root");
  });
});
