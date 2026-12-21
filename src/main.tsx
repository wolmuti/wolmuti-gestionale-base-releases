import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { installGlobalLogging } from "./lib/logger";
import "./styles.css";

installGlobalLogging();

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
