import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { calculate, CORR_MAX, defaultState, fmtUSD, type ModelState } from "@htl/proforma-core";
import { PfRoot } from "../PfRoot";
import { BucketsTable } from "./BucketsTable";
import { ComparisonLedger } from "./ComparisonLedger";
import { NmlsGate } from "./NmlsGate";
import { ProFormaCalculator } from "./ProFormaCalculator";
import { SendRecapCard } from "./SendRecapCard";
import { TeamDialog } from "./TeamDialog";
import { useProForma } from "./useProForma";
import { fmtDiff, fmtSignedUSD } from "./format";

afterEach(cleanup);

const sample = (over: Partial<ModelState> = {}): ModelState => ({
  ...defaultState(),
  recruitName: "Jordan Smith",
  nmls: "123456",
  annualVolume: 48_000_000,
  annualFiles: 160,
  currentSplit: 2.0,
  ...over,
});

/** A calculator bound to a sample state, for component tests. */
function Harness(props: Omit<React.ComponentProps<typeof ProFormaCalculator>, "proforma"> & { initial?: ModelState }) {
  const { initial, ...rest } = props;
  const pf = useProForma(initial ?? sample());
  return (
    <PfRoot>
      <ProFormaCalculator proforma={pf} {...rest} />
    </PfRoot>
  );
}

describe("useProForma", () => {
  it("starts from the default state and keeps the average loan in step with volume ÷ files", () => {
    const { result } = renderHook(() => useProForma());
    expect(result.current.state.annualVolume).toBe(0);
    act(() => result.current.actions.patch({ annualVolume: 12_000_000, annualFiles: 40 }));
    expect(result.current.state.avgLoanAmount).toBe(300_000);
    expect(result.current.calc.finalLoNetComp).toBeGreaterThan(0);
  });

  it("derives the ledger, the mix preset and the corr flags from the state", () => {
    const { result } = renderHook(() => useProForma(sample()));
    expect(result.current.mixPreset).toBe("balanced");
    expect(result.current.corrActive).toBe(true); // correspondent is on by default
    expect(result.current.corrUplift).not.toBe(0);
    expect(result.current.ledger.hasComparison).toBe(true);
    act(() => result.current.actions.setCorrEnabled(false));
    expect(result.current.corrActive).toBe(false);
    expect(result.current.corrUplift).toBe(0);
    act(() => result.current.actions.setMixPct("fha", 30));
    expect(result.current.mixPreset).toBeNull();
  });

  it("gives a new employee an id and clamps correspondent comp through the engine", () => {
    const { result } = renderHook(() => useProForma(sample()));
    act(() => result.current.actions.addEmployee({ name: "Pat", role: "Processor", salary: 50_000, salarySource: "HTL", qmBonus: 0, nonQmBonus: 0, bonusSource: "HTL", extraBonus: 0 }));
    expect(result.current.hasPayroll).toBe(true);
    expect(result.current.state.employees[0].id).toBeTruthy();
    act(() => result.current.actions.setBucket("corr_qm", { compPct: 99 }));
    expect(result.current.state.buckets.find(b => b.key === "corr_qm")!.compPct).toBe(CORR_MAX);
    act(() => result.current.actions.reset());
    expect(result.current.state).toEqual(defaultState());
  });
});

describe("format", () => {
  it("signs differences and leaves zero unsigned", () => {
    expect(fmtDiff(12_000, "usd")).toBe("+$12,000");
    expect(fmtDiff(-400, "usd")).toBe("−$400");
    expect(fmtDiff(0.2, "usd")).toBe("$0");
    expect(fmtDiff(40.4, "bps")).toBe("+40");
    expect(fmtDiff(null, "count")).toBe("—");
    expect(fmtSignedUSD(-1)).toBe("−$1");
  });
});

describe("ComparisonLedger", () => {
  it("shows the five rows with today, Hometown and the difference, and one sentence with the gain", () => {
    const s = sample();
    const pf = { state: s, calc: calculate(s) };
    const { result } = renderHook(() => useProForma(s));
    render(
      <PfRoot>
        <ComparisonLedger ledger={result.current.ledger} />
      </PfRoot>,
    );
    const table = screen.getByRole("table");
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(6); // header + 5 metrics
    expect(within(table).getByText("Net comp (BPS)")).toBeInTheDocument();
    expect(within(table).getByText("Annual net comp")).toBeInTheDocument();
    const gain = pf.calc.diffAnnual!;
    expect(screen.getByRole("heading", { level: 2 }).textContent).toContain(fmtSignedUSD(gain));
    expect(screen.getByRole("heading", { level: 2 }).textContent).toContain(gain >= 0 ? "more per year" : "less per year");
  });

  it("without a current comp it states the Hometown figure and asks for BPS", () => {
    const s = sample({ currentSplit: null });
    const { result } = renderHook(() => useProForma(s));
    render(
      <PfRoot>
        <ComparisonLedger ledger={result.current.ledger} />
      </PfRoot>,
    );
    expect(screen.getByRole("heading", { level: 2 }).textContent).toContain(fmtUSD(calculate(s).finalLoNetComp));
    expect(screen.getByText(/enter your current comp in bps/i)).toBeInTheDocument();
  });
});

describe("ProFormaCalculator", () => {
  it("admin mode shows the split override; recruit mode shows the locked band and the send card", () => {
    const { unmount } = render(<Harness mode="admin" />);
    expect(screen.getByRole("group", { name: "Hometown Lending split" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Email me this recap")).not.toBeInTheDocument();
    unmount();
    render(<Harness mode="recruit" send={{ onSend: async () => {} }} />);
    expect(screen.queryByRole("group", { name: "Hometown Lending split" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Email me this recap")).toBeInTheDocument();
  });

  it("locks RETR-sourced production and marks hand-entered production as self-reported", () => {
    const { unmount } = render(<Harness mode="lo" initial={sample({ retrSourced: true })} />);
    expect(screen.getByText("Verified production")).toBeInTheDocument();
    expect(screen.queryByText(/self-reported/i)).not.toBeInTheDocument();
    unmount();
    render(<Harness mode="lo" />);
    expect(screen.getByText(/self-reported production/i)).toBeInTheDocument();
  });

  it("hides the pull control without onPull, and refuses to pull without an NMLS", async () => {
    const { unmount } = render(<Harness mode="lo" />);
    expect(screen.queryByRole("button", { name: "Pull" })).not.toBeInTheDocument();
    unmount();
    const onPull = vi.fn();
    render(<Harness mode="lo" initial={sample({ nmls: "" })} onPull={onPull} />);
    fireEvent.click(screen.getByRole("button", { name: "Pull" }));
    expect(onPull).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(/enter the nmls/i);
    fireEvent.change(screen.getByLabelText("NMLS number"), { target: { value: "123-456" } });
    fireEvent.click(screen.getByRole("button", { name: "Pull" }));
    expect(onPull).toHaveBeenCalledWith("123456", 12);
  });

  it("the payroll question: 'no' reports false, 'yes' reports true and opens the team editor", () => {
    const onAnswer = vi.fn();
    const { unmount } = render(<Harness mode="recruit" askPayroll onPayrollAnswer={onAnswer} />);
    fireEvent.click(screen.getByRole("button", { name: "No" }));
    expect(onAnswer).toHaveBeenCalledWith(false);
    unmount();
    render(<Harness mode="recruit" askPayroll onPayrollAnswer={onAnswer} />);
    fireEvent.click(screen.getByRole("button", { name: /yes, add my team/i }));
    expect(onAnswer).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole("dialog", { name: /team and payroll/i })).toBeInTheDocument();
    expect(screen.getByText(/no team members yet/i)).toBeInTheDocument();
  });

  it("showTeam={false} removes every payroll concept from the page", () => {
    render(<Harness mode="recruit" showTeam={false} />);
    expect(screen.queryByText(/team and payroll/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /add team/i })).not.toBeInTheDocument();
  });
});

describe("BucketsTable", () => {
  it("lists the active buckets, lets correspondent comp be edited inside its band, and totals", () => {
    function T() {
      const pf = useProForma(sample({ buckets: defaultState().buckets.map(b => ({ ...b, active: true })) }));
      return (
        <PfRoot>
          <BucketsTable proforma={pf} />
          <output data-testid="corr">{pf.state.buckets.find(b => b.key === "corr_qm")!.compPct}</output>
        </PfRoot>
      );
    }
    render(<T />);
    const input = screen.getByLabelText(/correspondent qm comp percent/i);
    fireEvent.change(input, { target: { value: "20" } });
    expect(screen.getByTestId("corr")).toHaveTextContent(String(CORR_MAX));
    expect(screen.getByText("Total")).toBeInTheDocument();
  });

  it("shows each bucket's allocated files from the calc, not the state's stale fileCount", () => {
    const s = sample();
    const calc = calculate(s);
    function T() {
      const pf = useProForma(s);
      return (
        <PfRoot>
          <BucketsTable proforma={pf} />
        </PfRoot>
      );
    }
    render(<T />);
    const shown = calc.buckets.filter(c => c.bucket.active && c.bucket.key !== "broker_nonqm");
    expect(shown.length).toBeGreaterThan(1);
    let sum = 0;
    for (const c of shown) {
      expect(c.bucket.fileCount).toBeGreaterThan(0); // the mix allocates every active bucket here
      const row = screen.getByText(c.bucket.label).closest("tr")!;
      expect(within(row).getByText(String(c.bucket.fileCount))).toBeInTheDocument();
      sum += c.bucket.fileCount;
    }
    expect(sum).toBe(s.annualFiles);
    const total = screen.getByText("Total").closest("tr")!;
    expect(within(total).getByText(String(s.annualFiles))).toBeInTheDocument();
  });
});

describe("TeamDialog", () => {
  it("adds a processor on the defaults and removes them again", () => {
    function T() {
      const pf = useProForma(sample());
      return (
        <PfRoot>
          <TeamDialog open onOpenChange={() => {}} employees={pf.state.employees} calc={pf.calc} onAdd={pf.actions.addEmployee} onUpdate={pf.actions.updateEmployee} onRemove={pf.actions.removeEmployee} />
        </PfRoot>
      );
    }
    render(<T />);
    fireEvent.click(screen.getByRole("button", { name: /add processor/i }));
    expect(screen.queryByText(/no team members yet/i)).not.toBeInTheDocument();
    expect(screen.getByText(/team payroll for the period/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /remove processor/i }));
    expect(screen.getByText(/no team members yet/i)).toBeInTheDocument();
  });
});

describe("SendRecapCard", () => {
  it("rejects a bad address inline, sends a good one, then offers the booking link", async () => {
    const onSend = vi.fn().mockResolvedValue(undefined);
    render(
      <PfRoot>
        <SendRecapCard onSend={onSend} bookingUrl="https://example.com/book" bookingLabel="Book a call" />
      </PfRoot>,
    );
    const input = screen.getByLabelText("Email me this recap");
    fireEvent.change(input, { target: { value: "nope" } });
    fireEvent.click(screen.getByRole("button", { name: /send recap/i }));
    expect(onSend).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(/valid email/i);
    fireEvent.change(input, { target: { value: "jordan@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: /send recap/i }));
    await waitFor(() => expect(onSend).toHaveBeenCalledWith("jordan@example.com"));
    expect(await screen.findByText("Recap sent")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /book a call/i })).toHaveAttribute("href", "https://example.com/book");
  });

  it("shows the host's error message and stays on the form", async () => {
    const onSend = vi.fn().mockRejectedValue(new Error("Already sent this week"));
    render(
      <PfRoot>
        <SendRecapCard onSend={onSend} />
      </PfRoot>,
    );
    fireEvent.change(screen.getByLabelText("Email me this recap"), { target: { value: "jordan@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: /send recap/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Already sent this week");
    expect(screen.getByRole("button", { name: /send recap/i })).toBeInTheDocument();
  });

  it("with emptyReason there is no form at all", () => {
    render(
      <PfRoot>
        <SendRecapCard onSend={async () => {}} emptyReason="Enter your production first." />
      </PfRoot>,
    );
    expect(screen.queryByLabelText("Email me this recap")).not.toBeInTheDocument();
    expect(screen.getByText("Enter your production first.")).toBeInTheDocument();
  });
});

describe("NmlsGate", () => {
  it("normalizes the number, converts BPS, and refuses an empty NMLS inline", () => {
    const onSubmit = vi.fn();
    const onSkip = vi.fn();
    render(<NmlsGate onSubmit={onSubmit} onSkip={onSkip} fullScreen={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(/enter the nmls/i);
    fireEvent.change(screen.getByLabelText("NMLS number"), { target: { value: "NMLS #123-456" } });
    fireEvent.change(screen.getByLabelText(/current comp in bps/i), { target: { value: "200" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(onSubmit).toHaveBeenCalledWith({ nmls: "123456", currentSplit: 2 });
    fireEvent.click(screen.getByRole("button", { name: /start without an nmls/i }));
    expect(onSkip).toHaveBeenCalled();
  });

  it("busy disables the form and names the wait", () => {
    render(<NmlsGate onSubmit={() => {}} busy fullScreen={false} />);
    expect(screen.getByLabelText("NMLS number")).toBeDisabled();
    expect(screen.getByRole("button", { name: /looking up/i })).toHaveAttribute("aria-busy", "true");
  });
});
