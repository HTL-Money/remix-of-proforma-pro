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
import "./index.css";
import "@htl/proforma-ui/styles.css";

createRoot(document.getElementById("root")!).render(<App />);
