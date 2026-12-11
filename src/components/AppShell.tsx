// The team frame: a navy sidebar on desktop, a slide-over drawer on a phone,
// the page on the canvas to the right. Wraps every team route; recruits get
// no frame at all.
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Calculator, LayoutDashboard, Link2, ListChecks, LogOut, Mail, Menu, Palette, Table2 } from "lucide-react";
import { PfRoot } from "@htl/proforma-ui";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { ChangePasswordDialog } from "@/components/ChangePasswordDialog";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

// adminOnly pages carry the recruiting playbook (targets, everyone's sends,
// the CRM) — hidden from LO accounts. The database enforces the same split
// via is_admin() RLS policies; this filter is just matching chrome.
const TEAM_NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, adminOnly: true },
  { to: "/calculator", label: "Calculator", icon: Calculator },
  { to: "/targets", label: "Targets", icon: ListChecks, adminOnly: true },
  { to: "/links", label: "Recruit links", icon: Link2 },
  { to: "/emails", label: "Sent emails", icon: Mail, adminOnly: true },
  // Submissions is LO-visible: RLS scopes it to their own rows ("own proformas"
  // policy), so an LO sees exactly the recruits they've touched, nobody else's.
  { to: "/submissions", label: "Submissions", icon: Table2 },
  { to: "/design", label: "Design", icon: Palette, adminOnly: true },
];

/** One sidebar row: a nav link, the password dialog's trigger, sign out. */
const sidebarItemClass = (active = false) =>
  cn(
    "flex w-full items-center gap-3 rounded px-3 py-2.5 text-left text-sm font-medium outline-none transition-colors",
    "focus-visible:ring-2 focus-visible:ring-pf-accent focus-visible:ring-offset-2 focus-visible:ring-offset-pf-primary",
    active
      ? "border-l-2 border-pf-accent bg-white/10 pl-[10px] text-white"
      : "text-white/70 hover:bg-white/5 hover:text-white",
  );

const SidebarContent = ({ onNavigate }: { onNavigate?: () => void }) => {
  const location = useLocation();
  const { user, authRequired, isAdmin, signOut } = useAuth();
  const items = TEAM_NAV.filter(item => isAdmin || !item.adminOnly);
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-5 pt-6">
        <div className="font-display text-lg font-semibold leading-tight text-pf-mint">Hometown Lending</div>
        <div className="mt-0.5 text-2xs uppercase tracking-[0.18em] text-white/60">LO recruiting</div>
      </div>
      <nav className="flex-1 space-y-1 px-3" aria-label="Main">
        {items.map(item => {
          // "/" only exists as a nav target for team members; the calculator
          // also renders at "/" for a signed-out visitor, so both paths count.
          const active = item.to === "/"
            ? location.pathname === "/"
            : item.to === "/calculator"
              ? location.pathname === "/" || location.pathname.startsWith("/calculator")
              : location.pathname.startsWith(item.to);
          return (
            <Link key={item.to} to={item.to} onClick={onNavigate} aria-current={active ? "page" : undefined} className={sidebarItemClass(active)}>
              <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      {authRequired && user ? (
        <div className="space-y-1 border-t border-white/10 px-3 pb-5 pt-3">
          <p className="truncate px-3 pb-1 text-xs text-white/60" title={user.email ?? undefined}>
            {user.email}
          </p>
          <ChangePasswordDialog triggerClassName={sidebarItemClass()} />
          <button type="button" onClick={() => signOut()} className={sidebarItemClass()}>
            <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
};

export const AppShell = ({ children }: { children: React.ReactNode }) => {
  const [open, setOpen] = useState(false);
  const { user, authRequired, loading } = useAuth();
  const isTeamMember = !authRequired || !!user;

  // While the session is still resolving we don't yet know which frame to
  // draw — a blank canvas instead of flashing a sidebar at a recruit or a
  // bare page at a team member.
  if (authRequired && loading) return <div className="min-h-screen bg-pf-canvas" />;

  // External visitors see ONLY the pro forma: no sidebar, no drawer, no
  // "Team sign in". This is a recruit-facing surface reached from a public
  // link; the internal chrome reads as clutter (or worse, as something
  // they're locked out of). Team sign-in stays reachable by direct URL.
  if (!isTeamMember) return <>{children}</>;

  return (
    <PfRoot className="min-h-screen bg-pf-canvas text-pf-ink">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col bg-pf-primary text-pf-primary-fg md:flex">
        <SidebarContent />
      </aside>

      {/* Phone: top bar + drawer */}
      <header className="sticky top-0 z-40 flex items-center gap-3 bg-pf-primary px-4 py-3 text-pf-primary-fg md:hidden">
        <button
          type="button"
          aria-label="Open menu"
          onClick={() => setOpen(true)}
          className="inline-flex h-10 w-10 items-center justify-center rounded text-white outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-pf-accent"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <span className="font-display font-semibold text-pf-mint">Hometown Lending</span>
      </header>
      {/* Radix Sheet supplies the modal behaviour a hand-rolled drawer lacks:
          focus trap, Escape-to-close, aria-modal, and body scroll lock. */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-64 border-white/10 bg-pf-primary p-0 text-pf-primary-fg md:hidden [&>button]:text-white [&>button]:opacity-80">
          <SheetTitle className="sr-only">Navigation menu</SheetTitle>
          <SidebarContent onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      <main className="md:pl-60">{children}</main>
    </PfRoot>
  );
};
