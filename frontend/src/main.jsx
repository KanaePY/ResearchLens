import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/crimson-pro/600.css";
import "@fontsource/lato/400.css";
import "@fontsource/lato/700.css";
import "@fontsource/source-code-pro/400.css";
import "./styles/tokens.css";
import "./styles/auth.css";
import "./styles/app.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
