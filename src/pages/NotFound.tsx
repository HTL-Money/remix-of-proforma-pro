import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button, PfRoot } from "@htl/proforma-ui";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <PfRoot className="flex min-h-screen items-center justify-center bg-pf-canvas px-4 py-12 text-pf-ink">
      <div className="flex w-full max-w-md flex-col items-center gap-3 text-center">
        <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-pf-ink-subtle">404</p>
        <h1 className="font-display text-2xl font-semibold leading-tight text-pf-primary md:text-3xl">Page not found</h1>
        <p className="text-sm text-pf-ink-muted">There is nothing at this address.</p>
        <Button asChild variant="link">
          <Link to="/">Back to the home page</Link>
        </Button>
      </div>
    </PfRoot>
  );
};

export default NotFound;
