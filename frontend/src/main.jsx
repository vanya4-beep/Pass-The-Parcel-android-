
import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { initializeApp } from "./app.js";

function Root() {
  useEffect(() => {
    initializeApp();
  }, []);

  return <App />;
}

createRoot(document.getElementById("root")).render(<Root />);
