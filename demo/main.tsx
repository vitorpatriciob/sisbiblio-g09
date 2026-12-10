import { createRoot } from "react-dom/client";
import { GraduationCap } from "lucide-react";
import SisBiblio from "../app/sisbiblio";
import { demoTransport } from "./store";
import "../app/globals.css";
import "./demo.css";

const user = { displayName: "Bibliotecário", email: "demo@exemplo.com" };
const root = document.getElementById("root");
if (!root) throw new Error("O elemento de abertura da biblioteca não foi encontrado.");

createRoot(root).render(
  <div className="demo-app">
    <aside className="demo-banner" aria-label="Informações sobre esta demonstração">
      <GraduationCap size={18} aria-hidden="true" />
      <p><strong>Demonstração acadêmica</strong><span aria-hidden="true"> · </span>dados salvos neste navegador</p>
    </aside>
    <SisBiblio user={user} transport={demoTransport} demoMode />
  </div>,
);
