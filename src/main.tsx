import { createRoot } from "react-dom/client";
import App from "./App.tsx";
// Fonts are self-hosted: the CSP (vercel.json) allows style-src and font-src
// from 'self' only, which silently blocked the old Google Fonts <link>, so
// production had been rendering in system fonts. Vite emits these as hashed
// /assets/*.woff2 files, which 'self' covers.
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/playfair-display/600.css";
import "@fontsource/playfair-display/700.css";
import "@fontsource/playfair-display/800.css";
// The package stylesheet goes first. Its `.pf-root` reset (specificity 0,1,0)
// ties with the app's utilities, and a tie goes to whichever loads later: with
// the package last, `text-3xl font-semibold` on an app <h1> inside a PfRoot
// lost to the reset's `font-size: inherit` and rendered as body text.
import "@htl/proforma-ui/styles.css";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);
