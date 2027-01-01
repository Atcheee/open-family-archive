import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.jsx";
import "./styles.css";
import "./cards.css";

// The page has a light and a dark look of its own and follows the phone. Saying so keeps browsers and dark-mode extensions from recolouring it.
const say = (name, content, media) => document.head.append(Object.assign(document.createElement("meta"), { name, content, ...(media && { media }) }));
document.querySelector('meta[name="viewport"]').content += ", viewport-fit=cover";
say("color-scheme", "light dark");
say("darkreader-lock", "");
say("theme-color", "#f3f0e8", "(prefers-color-scheme: light)");
say("theme-color", "#272622", "(prefers-color-scheme: dark)");

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
