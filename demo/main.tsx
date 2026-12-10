import { createRoot } from "react-dom/client";
import SisBiblio from "../app/sisbiblio";
import { demoTransport } from "./store";
import "../app/globals.css";

const user = { displayName: "Bibliotecário", email: "demo@exemplo.com" };
const root = document.getElementById("root");
if (!root) throw new Error("O elemento de abertura da biblioteca não foi encontrado.");

createRoot(root).render(
  <SisBiblio user={user} transport={demoTransport} demoMode />,
);
