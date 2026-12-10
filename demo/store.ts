import { ValidationError, parseClient, parseWork, integer, requiredText } from "../lib/validation.ts";
import { initialData } from "./seed.ts";

type Client = { id: string; name: string; cpf: string; email: string; phone: string; createdAt: string; archived: boolean };
type Item = { id: string; code: string; status: "available" | "loaned" | "removed"; reason: string | null };
type Work = { id: string; title: string; author: string; type: "livro" | "revista"; publisher: string; year: number | null; category: string; coverColor: string; description: string; archived: boolean; items: Item[]; createdAt?: string };
type Loan = { id: string; clientId: string; itemId: string; workId: string; borrowedAt: string; returnedAt: string | null };
type Reservation = { id: string; clientId: string; workId: string; status: "active" | "fulfilled" | "cancelled"; createdAt: string; closedAt: string | null };
export type LibraryData = { clients: Client[]; works: Work[]; loans: Loan[]; reservations: Reservation[]; activity: { id: string; action: string; message: string; createdAt: string }[]; demo: boolean };

export class DemoError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DemoError";
  }
}

/** Apply one operation without mutating the caller's snapshot, including on failure. */
export function applyDemoAction(input: LibraryData, action: string, payload: Record<string, unknown>): { message: string; data: LibraryData } {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new ValidationError("Os dados enviados são inválidos.");
  const data = structuredClone(input);
  const now = new Date().toISOString();
  const key = (value: unknown) => requiredText(value, "Identificador", 100);
  const client = (value: unknown) => {
    const found = data.clients.find((entry) => entry.id === key(value));
    if (!found) throw new DemoError("Registro não encontrado.");
    return found;
  };
  const work = (value: unknown) => {
    const found = data.works.find((entry) => entry.id === key(value));
    if (!found) throw new DemoError("Registro não encontrado.");
    return found;
  };
  const item = (value: unknown) => {
    const itemId = key(value);
    for (const owner of data.works) {
      const found = owner.items.find((entry) => entry.id === itemId);
      if (found) return { item: found, work: owner };
    }
    throw new DemoError("Registro não encontrado.");
  };
  const audit = (message: string) => {
    data.activity.unshift({ id: crypto.randomUUID(), action, message, createdAt: now });
    data.activity = data.activity.slice(0, 50);
  };
  const addItems = (owner: Work, quantity: number) => {
    const codes = new Set(data.works.flatMap((entry) => entry.items.map((copy) => copy.code)));
    for (let n = 0; n < quantity; n++) {
      let id: string, code: string;
      do {
        id = crypto.randomUUID();
        code = `${owner.type === "revista" ? "REV" : "LIV"}-${id.slice(0, 8).toUpperCase()}`;
      } while (codes.has(code));
      codes.add(code);
      owner.items.push({ id, code, status: "available", reason: null });
    }
  };
  const openLoan = (itemId: string) => data.loans.some((loan) => loan.itemId === itemId && !loan.returnedAt);
  const hasAvailable = (owner: Work) => owner.items.some((copy) => copy.status !== "removed" && !openLoan(copy.id));
  let message: string;

  if (action === "createClient" || action === "updateClient") {
    const fields = parseClient(payload);
    const existing = action === "updateClient" ? client(payload.id) : undefined;
    if (existing?.archived) throw new DemoError("Este cliente foi excluído.");
    if (data.clients.some((entry) => !entry.archived && entry.cpf === fields.cpf && entry.id !== existing?.id)) {
      throw new DemoError("Cliente já cadastrado com este CPF.");
    }
    if (existing) Object.assign(existing, fields);
    else data.clients.unshift({ id: crypto.randomUUID(), ...fields, archived: false, createdAt: now });
    audit(`${fields.name}: cadastro ${existing ? "atualizado" : "criado"}.`);
    message = existing ? "Cliente atualizado!" : "Cliente cadastrado!";
  } else if (action === "deleteClient") {
    const entry = client(payload.id);
    if (entry.archived) throw new DemoError("Este cliente já foi excluído.");
    if (data.loans.some((loan) => loan.clientId === entry.id && !loan.returnedAt) || data.reservations.some((r) => r.clientId === entry.id && r.status === "active")) {
      throw new DemoError("O cliente possui empréstimo ou reserva em aberto. Encerre as operações antes de excluir.");
    }
    entry.archived = true;
    audit(`${entry.name}: cadastro excluído.`);
    message = "Cliente excluído!";
  } else if (action === "createWork" || action === "updateWork") {
    const fields = parseWork(payload);
    const existing = action === "updateWork" ? work(payload.id) : undefined;
    if (existing?.archived) throw new DemoError("Esta obra foi excluída.");
    if (existing) Object.assign(existing, fields);
    else {
      const quantity = integer(payload.copies, "Quantidade de cópias", 1, 30);
      const entry: Work = { id: crypto.randomUUID(), ...fields, archived: false, createdAt: now, items: [] };
      data.works.unshift(entry);
      addItems(entry, quantity);
    }
    audit(`${fields.title}: obra ${existing ? "atualizada" : "cadastrada"}.`);
    message = existing ? "Obra atualizada!" : "Obra cadastrada!";
  } else if (action === "deleteWork") {
    const entry = work(payload.id);
    if (entry.archived) throw new DemoError("Esta obra já foi excluída.");
    if (data.loans.some((loan) => loan.workId === entry.id && !loan.returnedAt) || data.reservations.some((r) => r.workId === entry.id && r.status === "active")) {
      throw new DemoError("Esta obra possui empréstimos ou reservas ativos. Encerre as operações antes de excluir.");
    }
    entry.archived = true;
    audit(`${entry.title}: obra excluída do acervo.`);
    message = "Obra excluída!";
  } else if (action === "addCopies") {
    const entry = work(payload.workId);
    const quantity = integer(payload.quantity, "Quantidade de cópias", 1, 30);
    if (entry.archived) throw new DemoError("Esta obra foi excluída.");
    addItems(entry, quantity);
    audit(`${quantity} cópia(s) adicionada(s) a ${entry.title}.`);
    message = "Cópias adicionadas ao acervo!";
  } else if (action === "removeItem") {
    if (payload.reason !== "danificado" && payload.reason !== "obsoleto") throw new ValidationError("Informe se o item está danificado ou obsoleto.");
    const entry = item(payload.itemId);
    if (openLoan(entry.item.id)) throw new DemoError("Item emprestado não pode ser removido.");
    if (entry.item.status === "removed") throw new DemoError("Este item já foi removido do acervo.");
    entry.item.status = "removed";
    entry.item.reason = payload.reason;
    audit(`${entry.item.code}: cópia removida por estar ${payload.reason}.`);
    message = "Item removido do acervo!";
  } else if (action === "createLoan") {
    const borrower = client(payload.clientId);
    const entry = item(payload.itemId);
    if (borrower.archived) throw new DemoError("Cliente não encontrado.");
    if (entry.work.archived || entry.item.status === "removed") throw new DemoError("Este item não está disponível no acervo.");
    if (openLoan(entry.item.id)) throw new DemoError("Item indisponível. Ele já possui um empréstimo em aberto.");
    data.loans.unshift({ id: crypto.randomUUID(), clientId: borrower.id, itemId: entry.item.id, workId: entry.work.id, borrowedAt: now, returnedAt: null });
    entry.item.status = "loaned";
    for (const reservation of data.reservations) {
      if (reservation.clientId === borrower.id && reservation.workId === entry.work.id && reservation.status === "active") {
        reservation.status = "fulfilled";
        reservation.closedAt = now;
      }
    }
    audit(`${borrower.name} retirou ${entry.work.title}.`);
    message = "Empréstimo realizado! A reserva do cliente, se existente, foi encerrada.";
  } else if (action === "returnLoan") {
    const loanId = key(payload.loanId);
    const loan = data.loans.find((entry) => entry.id === loanId);
    if (!loan) throw new DemoError("Registro não encontrado.");
    if (loan.returnedAt) throw new DemoError("Este empréstimo já foi devolvido.");
    const entry = item(loan.itemId);
    loan.returnedAt = now;
    if (entry.item.status !== "removed") entry.item.status = "available";
    audit(`${entry.work.title}: devolução registrada.`);
    message = "Devolução registrada! O item está disponível novamente.";
  } else if (action === "createReservation") {
    const borrower = client(payload.clientId);
    const entry = work(payload.workId);
    if (borrower.archived || entry.archived) throw new DemoError("Cliente ou obra indisponível.");
    if (hasAvailable(entry)) throw new DemoError("Há cópias disponíveis. Realize um empréstimo.");
    if (data.reservations.some((r) => r.clientId === borrower.id && r.workId === entry.id && r.status === "active")) throw new DemoError("Este cliente já possui uma reserva para esta obra.");
    data.reservations.unshift({ id: crypto.randomUUID(), clientId: borrower.id, workId: entry.id, status: "active", createdAt: now, closedAt: null });
    audit(`${borrower.name} reservou ${entry.title}.`);
    message = "Reserva registrada!";
  } else if (action === "cancelReservation") {
    const reservationId = key(payload.id);
    const reservation = data.reservations.find((entry) => entry.id === reservationId);
    if (!reservation) throw new DemoError("Registro não encontrado.");
    if (reservation.status !== "active") throw new DemoError("Esta reserva já foi encerrada.");
    const entry = work(reservation.workId);
    reservation.status = "cancelled";
    reservation.closedAt = now;
    audit(`${entry.title}: reserva cancelada.`);
    message = "Reserva cancelada!";
  } else {
    throw new ValidationError("Operação não reconhecida.");
  }
  data.demo = true;
  return { message, data };
}

const DATABASE_NAME = "sisbiblio-demo-v1";
const STORE_NAME = "library";
let opening: Promise<IDBDatabase> | undefined;

function openDatabase(): Promise<IDBDatabase> {
  if (opening) return opening;
  if (typeof indexedDB === "undefined") return Promise.reject(new DemoError("Este navegador não oferece armazenamento local. Abra o sistema em um navegador atualizado."));
  opening = new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    let failed = false;
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME);
    };
    request.onerror = () => {
      failed = true;
      opening = undefined;
      reject(new DemoError("Não foi possível abrir os dados locais. Confira as permissões de armazenamento do navegador."));
    };
    request.onblocked = () => {
      failed = true;
      opening = undefined;
      reject(new DemoError("Feche outras abas antigas do SisBiblio e tente novamente."));
    };
    request.onsuccess = () => {
      if (failed) { request.result.close(); return; }
      const db = request.result;
      db.onversionchange = () => { db.close(); opening = undefined; };
      resolve(db);
    };
  });
  return opening;
}

async function transact(action?: string, payload: Record<string, unknown> = {}): Promise<{ message: string; data: LibraryData }> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    // A single read/write transaction serializes the complete read-modify-write
    // across tabs. No mutation is reported successful before durable commit.
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    let result: { message: string; data: LibraryData };
    let failure: unknown;
    const request = store.get("state");
    request.onsuccess = () => {
      try {
        const current = (request.result ?? structuredClone(initialData)) as LibraryData;
        result = action === undefined ? { message: "", data: structuredClone(current) } : applyDemoAction(current, action, payload);
        if (action !== undefined || request.result === undefined) store.put(result.data, "state");
      } catch (error) {
        failure = error;
        transaction.abort();
      }
    };
    transaction.oncomplete = () => resolve(result);
    transaction.onabort = () => reject(failure ?? new DemoError("Não foi possível salvar os dados locais. Nenhuma alteração foi concluída."));
    transaction.onerror = () => { failure ??= new DemoError("O navegador não conseguiu salvar os dados. Confira o espaço e as permissões de armazenamento."); };
  });
}

export const demoTransport = {
  async load(): Promise<LibraryData> { return (await transact()).data; },
  async mutate(action: string, payload: Record<string, unknown>): Promise<{ message: string; data: LibraryData }> { return transact(action, payload); },
};
