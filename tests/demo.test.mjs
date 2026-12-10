import test from "node:test";
import assert from "node:assert/strict";
import { applyDemoAction, demoTransport, DemoError } from "../demo/store.ts";
import { initialData } from "../demo/seed.ts";
import { ValidationError } from "../lib/validation.ts";

const seed = () => structuredClone(initialData);
const apply = (state, action, payload) => applyDemoAction(state, action, payload).data;
function createWork(state, copies = 1) {
  const title = `Obra de teste ${crypto.randomUUID()}`;
  const data = apply(state, "createWork", { title, author: "Autora de teste", type: "livro", copies });
  return { data, work: data.works.find((entry) => entry.title === title) };
}

test("loading the module and applying actions do not require window or IndexedDB", () => {
  assert.equal(typeof window, "undefined");
  assert.equal(typeof demoTransport.load, "function");
  assert.ok(seed().clients.length > 0);
});

test("creating and updating clients validates CPF and never modifies the input snapshot", () => {
  const before = seed();
  const frozen = structuredClone(before);
  const result = applyDemoAction(before, "createClient", { name: " Cliente teste ", cpf: "67598732116" });
  assert.deepEqual(before, frozen);
  const client = result.data.clients.find((entry) => entry.cpf === "67598732116");
  assert.ok(client);
  assert.equal(client.name, "Cliente teste");
  const edited = apply(result.data, "updateClient", { ...client, name: "Cliente atualizado", phone: "(61) 99999-0000" });
  assert.equal(edited.clients.find((entry) => entry.id === client.id).phone, "(61) 99999-0000");
  assert.throws(() => apply(edited, "createClient", { name: "Duplicado", cpf: client.cpf }), /já cadastrado/u);
  assert.throws(() => apply(before, "createClient", { name: "Inválido", cpf: "00000000000" }), ValidationError);
});

test("works and copies can be created, edited and added with unique copy codes", () => {
  const { data, work } = createWork(seed(), 2);
  let state = apply(data, "updateWork", { ...work, title: "Título editado", type: "revista", year: 2026 });
  state = apply(state, "addCopies", { workId: work.id, quantity: 3 });
  const edited = state.works.find((entry) => entry.id === work.id);
  assert.equal(edited.title, "Título editado");
  assert.equal(edited.items.length, 5);
  assert.equal(new Set(edited.items.map((entry) => entry.code)).size, 5);
  assert.ok(edited.items.slice(2).every((entry) => entry.code.startsWith("REV-")));
  assert.throws(() => apply(state, "addCopies", { workId: work.id, quantity: 31 }), ValidationError);
});

test("failed operations roll back every record and audit entry by cloning", () => {
  const before = seed();
  const copy = structuredClone(before);
  assert.throws(() => apply(before, "createWork", { title: "Não deve ficar", author: "Autor", copies: 0 }), ValidationError);
  assert.deepEqual(before, copy);
  assert.throws(() => apply(before, "notAnAction", {}), /não reconhecida/u);
  assert.deepEqual(before, copy);
});

test("the same item cannot have a second open loan or be removed while loaned", () => {
  const { data, work } = createWork(seed());
  const client = data.clients.find((entry) => !entry.archived);
  const state = apply(data, "createLoan", { clientId: client.id, itemId: work.items[0].id });
  assert.equal(state.works.find((entry) => entry.id === work.id).items[0].status, "loaned");
  assert.throws(() => apply(state, "createLoan", { clientId: client.id, itemId: work.items[0].id }), /indisponível/u);
  assert.throws(() => apply(state, "removeItem", { itemId: work.items[0].id, reason: "obsoleto" }), /emprestado/u);
  assert.equal(state.loans.filter((entry) => entry.itemId === work.items[0].id && !entry.returnedAt).length, 1);
});

test("reservation requires no available copies and rejects duplicate active reservations", () => {
  const { data, work } = createWork(seed(), 2);
  const [client, reserver] = data.clients.filter((entry) => !entry.archived);
  assert.throws(() => apply(data, "createReservation", { clientId: reserver.id, workId: work.id }), /cópias disponíveis/u);
  let state = apply(data, "createLoan", { clientId: client.id, itemId: work.items[0].id });
  assert.throws(() => apply(state, "createReservation", { clientId: reserver.id, workId: work.id }), /cópias disponíveis/u);
  state = apply(state, "createLoan", { clientId: client.id, itemId: work.items[1].id });
  state = apply(state, "createReservation", { clientId: reserver.id, workId: work.id });
  assert.throws(() => apply(state, "createReservation", { clientId: reserver.id, workId: work.id }), /já possui uma reserva/u);
});

test("return does not cancel reservations; new loan fulfills only the matching client's reservation", () => {
  const { data, work } = createWork(seed());
  const [borrower, reserver, other] = data.clients.filter((entry) => !entry.archived);
  let state = apply(data, "createLoan", { clientId: borrower.id, itemId: work.items[0].id });
  state = apply(state, "createReservation", { clientId: reserver.id, workId: work.id });
  state = apply(state, "createReservation", { clientId: other.id, workId: work.id });
  const loan = state.loans.find((entry) => entry.workId === work.id && !entry.returnedAt);
  state = apply(state, "returnLoan", { loanId: loan.id });
  assert.equal(state.reservations.filter((entry) => entry.workId === work.id && entry.status === "active").length, 2);
  assert.equal(state.works.find((entry) => entry.id === work.id).items[0].status, "available");
  state = apply(state, "createLoan", { clientId: reserver.id, itemId: work.items[0].id });
  const fulfilled = state.reservations.find((entry) => entry.workId === work.id && entry.clientId === reserver.id);
  assert.equal(fulfilled.status, "fulfilled");
  assert.ok(fulfilled.closedAt);
  assert.equal(state.reservations.find((entry) => entry.workId === work.id && entry.clientId === other.id).status, "active");
  assert.equal(state.loans.filter((entry) => entry.workId === work.id).length, 2);
});

test("active loans and reservations block archiving, and cancellation retains history", () => {
  const { data, work } = createWork(seed());
  const [borrower, reserver] = data.clients.filter((entry) => !entry.archived);
  let state = apply(data, "createLoan", { clientId: borrower.id, itemId: work.items[0].id });
  state = apply(state, "createReservation", { clientId: reserver.id, workId: work.id });
  assert.throws(() => apply(state, "deleteClient", { id: borrower.id }), /empréstimo ou reserva/u);
  assert.throws(() => apply(state, "deleteClient", { id: reserver.id }), /empréstimo ou reserva/u);
  assert.throws(() => apply(state, "deleteWork", { id: work.id }), /empréstimos ou reservas/u);
  const loan = state.loans.find((entry) => entry.workId === work.id && !entry.returnedAt);
  state = apply(state, "returnLoan", { loanId: loan.id });
  assert.throws(() => apply(state, "deleteWork", { id: work.id }), /empréstimos ou reservas/u);
  const reservation = state.reservations.find((entry) => entry.workId === work.id);
  state = apply(state, "cancelReservation", { id: reservation.id });
  assert.throws(() => apply(state, "cancelReservation", { id: reservation.id }), /já foi encerrada/u);
  state = apply(state, "deleteWork", { id: work.id });
  assert.equal(state.works.find((entry) => entry.id === work.id).archived, true);
  assert.equal(state.reservations.find((entry) => entry.id === reservation.id).status, "cancelled");
  assert.ok(state.loans.find((entry) => entry.id === loan.id).returnedAt);
});

test("removing a returned copy preserves the loan history and prevents new loans", () => {
  const { data, work } = createWork(seed());
  const client = data.clients.find((entry) => !entry.archived);
  let state = apply(data, "createLoan", { clientId: client.id, itemId: work.items[0].id });
  const loan = state.loans.find((entry) => entry.workId === work.id);
  state = apply(state, "returnLoan", { loanId: loan.id });
  assert.throws(() => apply(state, "returnLoan", { loanId: loan.id }), /já foi devolvido/u);
  state = apply(state, "removeItem", { itemId: work.items[0].id, reason: "danificado" });
  const copy = state.works.find((entry) => entry.id === work.id).items[0];
  assert.equal(copy.status, "removed");
  assert.equal(copy.reason, "danificado");
  assert.ok(state.loans.find((entry) => entry.id === loan.id).returnedAt);
  assert.throws(() => apply(state, "createLoan", { clientId: client.id, itemId: copy.id }), /não está disponível/u);
});

test("archived clients stay in history and cannot borrow; active CPF can be reused after archiving", () => {
  const result = applyDemoAction(seed(), "createClient", { name: "Cliente teste", cpf: "67598732116" });
  const client = result.data.clients.find((entry) => entry.cpf === "67598732116");
  let state = apply(result.data, "deleteClient", { id: client.id });
  assert.equal(state.clients.find((entry) => entry.id === client.id).archived, true);
  const available = state.works.find((entry) => !entry.archived && entry.items.some((copy) => copy.status === "available"));
  assert.throws(() => apply(state, "createLoan", { clientId: client.id, itemId: available.items.find((copy) => copy.status === "available").id }), /Cliente não encontrado/u);
  state = apply(state, "createClient", { name: "Cadastro novo", cpf: client.cpf });
  assert.equal(state.clients.filter((entry) => entry.cpf === client.cpf && !entry.archived).length, 1);
  assert.equal(state.clients.filter((entry) => entry.cpf === client.cpf).length, 2);
});

test("audit contains at most fifty newest entries and leaves source snapshots unchanged", () => {
  const before = seed();
  let state = before;
  const client = state.clients.find((entry) => !entry.archived);
  for (let i = 0; i < 55; i++) state = apply(state, "updateClient", { ...client, name: `Nome ${i}` });
  assert.equal(state.activity.length, 50);
  assert.match(state.activity[0].message, /Nome 54/u);
  assert.equal(new Set(state.activity.map((entry) => entry.id)).size, 50);
  assert.notEqual(before.clients.find((entry) => entry.id === client.id).name, "Nome 54");
});

test("missing records, invalid actions and malformed payloads fail clearly without mutation", () => {
  const state = seed();
  const original = structuredClone(state);
  assert.throws(() => apply(state, "deleteClient", { id: "missing" }), DemoError);
  assert.throws(() => applyDemoAction(state, "createLoan", null), ValidationError);
  assert.throws(() => apply(state, "createReservation", { clientId: "missing", workId: "missing" }), /não encontrado/u);
  assert.deepEqual(state, original);
});
