import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync, mkdtempSync, unlinkSync, rmdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { snapshot, mutate, LibraryError } from "../lib/library.ts";

const projectDir = dirname(dirname(fileURLToPath(import.meta.url)));
const migrationsDir = join(projectDir, "drizzle");
const migrationFiles = readdirSync(migrationsDir).filter((name) => /^\d.*\.sql$/u.test(name)).sort();
assert.ok(migrationFiles.length > 0, "Generate the real Drizzle migration before running the integration tests.");
const schemaSql = migrationFiles.map((name) => readFileSync(join(migrationsDir, name), "utf8")).join("\n");

/** Minimal D1 interface backed by an actual SQLite database and atomic batches. */
export class NodeD1 {
  constructor(database) {
    this.database = database;
  }

  prepare(query) {
    return new NodeD1Statement(this, query, []);
  }

  async batch(statements) {
    this.database.exec("BEGIN IMMEDIATE");
    try {
      const results = statements.map((statement) => statement.execute());
      this.database.exec("COMMIT");
      return results;
    } catch (error) {
      this.database.exec("ROLLBACK");
      throw error;
    }
  }
}

class NodeD1Statement {
  constructor(db, query, values) {
    this.db = db;
    this.query = query;
    this.values = values;
  }

  bind(...values) {
    return new NodeD1Statement(this.db, this.query, values);
  }

  execute() {
    const statement = this.db.database.prepare(this.query);
    if (/^\s*(?:SELECT|PRAGMA|WITH)\b/iu.test(this.query)) {
      const results = statement.all(...this.values).map((row) => ({ ...row }));
      return { success: true, results, meta: { changes: 0, duration: 0, rows_read: results.length, rows_written: 0 } };
    }
    const result = statement.run(...this.values);
    return {
      success: true,
      results: [],
      meta: { changes: Number(result.changes), last_row_id: Number(result.lastInsertRowid), duration: 0, rows_written: Number(result.changes) },
    };
  }

  async first(column) {
    const result = this.execute().results[0];
    if (!result) return null;
    return column === undefined ? result : result[column];
  }

  async all() {
    return this.execute();
  }

  async run() {
    return this.execute();
  }
}

function database(t) {
  const sql = new DatabaseSync(":memory:");
  sql.exec("PRAGMA foreign_keys=ON");
  sql.exec(schemaSql);
  t.after(() => sql.close());
  return new NodeD1(sql);
}

function cpf(base) {
  let digits = base;
  for (const length of [9, 10]) {
    let sum = 0;
    for (let i = 0; i < length; i++) sum += Number(digits[i]) * (length + 1 - i);
    const remainder = (sum * 10) % 11;
    digits += String(remainder === 10 ? 0 : remainder);
  }
  return digits;
}

async function createClient(db, name = "Cliente do teste", base = "675987321") {
  const digits = cpf(base);
  await mutate(db, "createClient", { name, cpf: digits, email: "cliente@exemplo.com", phone: "(61) 99999-1234" });
  return (await snapshot(db)).clients.find((client) => client.cpf === digits && !client.archived);
}

async function createWork(db, copies = 1) {
  const title = `Obra de teste ${crypto.randomUUID()}`;
  await mutate(db, "createWork", { title, author: "Autora de teste", type: "livro", copies, category: "Testes" });
  return (await snapshot(db)).works.find((work) => work.title === title);
}

function conflict(promise, expectedMessage) {
  return assert.rejects(promise, (error) => {
    assert.ok(error instanceof LibraryError, `Expected LibraryError, received ${error}`);
    assert.match(error.message, expectedMessage);
    return true;
  });
}

test("initial example data is seeded once and remains unchanged across snapshots and adapters", async (t) => {
  const db = database(t);
  const initial = await snapshot(db);
  assert.ok(initial.clients.length > 0);
  assert.ok(initial.works.some((work) => work.items.length > 1));
  assert.ok(initial.loans.some((loan) => !loan.returnedAt));

  const repeated = await snapshot(new NodeD1(db.database));
  assert.deepEqual(repeated, initial);
  const marker = await db.prepare("SELECT count(*) AS total FROM settings WHERE key='seeded'").first();
  assert.equal(marker.total, 1);

  const client = initial.clients.find((entry) => !entry.archived);
  await mutate(db, "updateClient", { ...client, name: "Nome editado após a carga inicial" });
  const afterEdit = await snapshot(new NodeD1(db.database));
  assert.equal(afterEdit.clients.find((entry) => entry.id === client.id).name, "Nome editado após a carga inicial");
  assert.equal(afterEdit.clients.length, initial.clients.length);
  assert.equal(afterEdit.works.length, initial.works.length);
  assert.equal(afterEdit.loans.length, initial.loans.length);
});

test("a duplicate active CPF is rejected without altering clients or activity", async (t) => {
  const db = database(t);
  const client = await createClient(db);
  const before = await snapshot(db);
  await conflict(mutate(db, "createClient", { name: "Outro nome", cpf: client.cpf }), /já cadastrado/u);
  const after = await snapshot(db);
  assert.deepEqual(after.clients, before.clients);
  assert.deepEqual(after.activity, before.activity);
});

test("two concurrent attempts cannot create two open loans for the same item", async (t) => {
  const db = database(t);
  const firstClient = await createClient(db, "Primeiro cliente", "675987321");
  const secondClient = await createClient(db, "Segundo cliente", "276543891");
  const work = await createWork(db);
  const attempts = await Promise.allSettled([
    mutate(db, "createLoan", { clientId: firstClient.id, itemId: work.items[0].id }),
    mutate(db, "createLoan", { clientId: secondClient.id, itemId: work.items[0].id }),
  ]);
  assert.equal(attempts.filter((result) => result.status === "fulfilled").length, 1);
  assert.equal(attempts.filter((result) => result.status === "rejected").length, 1);
  const state = await snapshot(db);
  assert.equal(state.loans.filter((loan) => loan.itemId === work.items[0].id && !loan.returnedAt).length, 1);
  assert.equal(state.works.find((entry) => entry.id === work.id).items[0].status, "loaned");
  await conflict(mutate(db, "createLoan", { clientId: secondClient.id, itemId: work.items[0].id }), /indisponível/u);
});

test("reservation is rejected while even one copy is available", async (t) => {
  const db = database(t);
  const client = await createClient(db);
  const work = await createWork(db, 2);
  await mutate(db, "createLoan", { clientId: client.id, itemId: work.items[0].id });
  await conflict(mutate(db, "createReservation", { clientId: client.id, workId: work.id }), /cópias disponíveis/u);
  const state = await snapshot(db);
  assert.equal(state.reservations.filter((entry) => entry.workId === work.id).length, 0);
});

test("returning a copy preserves reservations; lending it fulfills only that client's reservation", async (t) => {
  const db = database(t);
  const borrower = await createClient(db, "Cliente com empréstimo", "675987321");
  const reserver = await createClient(db, "Cliente com reserva", "276543891");
  const otherReserver = await createClient(db, "Outra reserva", "543198762");
  const work = await createWork(db);
  await mutate(db, "createLoan", { clientId: borrower.id, itemId: work.items[0].id });
  await mutate(db, "createReservation", { clientId: reserver.id, workId: work.id });
  await mutate(db, "createReservation", { clientId: otherReserver.id, workId: work.id });
  const loan = (await snapshot(db)).loans.find((entry) => entry.workId === work.id && !entry.returnedAt);

  await mutate(db, "returnLoan", { loanId: loan.id });
  const afterReturn = await snapshot(db);
  assert.equal(afterReturn.works.find((entry) => entry.id === work.id).items[0].status, "available");
  assert.equal(afterReturn.reservations.filter((entry) => entry.workId === work.id && entry.status === "active").length, 2);
  assert.ok(afterReturn.loans.find((entry) => entry.id === loan.id).returnedAt);

  await mutate(db, "createLoan", { clientId: reserver.id, itemId: work.items[0].id });
  const afterNewLoan = await snapshot(db);
  const fulfilled = afterNewLoan.reservations.find((entry) => entry.workId === work.id && entry.clientId === reserver.id);
  assert.equal(fulfilled.status, "fulfilled");
  assert.ok(fulfilled.closedAt);
  assert.equal(afterNewLoan.reservations.find((entry) => entry.workId === work.id && entry.clientId === otherReserver.id).status, "active");
  assert.equal(afterNewLoan.loans.filter((entry) => entry.workId === work.id).length, 2);
});

test("duplicate active reservation is rejected and explicit cancellation preserves its history", async (t) => {
  const db = database(t);
  const borrower = await createClient(db, "Cliente com empréstimo", "675987321");
  const reserver = await createClient(db, "Cliente com reserva", "276543891");
  const work = await createWork(db);
  await mutate(db, "createLoan", { clientId: borrower.id, itemId: work.items[0].id });
  await mutate(db, "createReservation", { clientId: reserver.id, workId: work.id });
  await conflict(mutate(db, "createReservation", { clientId: reserver.id, workId: work.id }), /já possui uma reserva/u);
  const reservation = (await snapshot(db)).reservations.find((entry) => entry.workId === work.id);
  await mutate(db, "cancelReservation", { id: reservation.id });
  const closed = (await snapshot(db)).reservations.find((entry) => entry.id === reservation.id);
  assert.equal(closed.status, "cancelled");
  assert.ok(closed.closedAt);
  await conflict(mutate(db, "cancelReservation", { id: reservation.id }), /já foi encerrada/u);
});

test("a loaned copy cannot be removed and neither active client nor work can be deleted", async (t) => {
  const db = database(t);
  const client = await createClient(db);
  const work = await createWork(db);
  await mutate(db, "createLoan", { clientId: client.id, itemId: work.items[0].id });
  await conflict(mutate(db, "removeItem", { itemId: work.items[0].id, reason: "obsoleto" }), /emprestado/u);
  await conflict(mutate(db, "deleteClient", { id: client.id }), /empréstimo ou reserva em aberto/u);
  await conflict(mutate(db, "deleteWork", { id: work.id }), /empréstimos ou reservas ativos/u);
  const state = await snapshot(db);
  assert.equal(state.clients.find((entry) => entry.id === client.id).archived, false);
  assert.equal(state.works.find((entry) => entry.id === work.id).archived, false);
  assert.equal(state.works.find((entry) => entry.id === work.id).items[0].status, "loaned");
});

test("an active reservation prevents deletion even after its copy is returned", async (t) => {
  const db = database(t);
  const borrower = await createClient(db, "Cliente com empréstimo", "675987321");
  const reserver = await createClient(db, "Cliente com reserva", "276543891");
  const work = await createWork(db);
  await mutate(db, "createLoan", { clientId: borrower.id, itemId: work.items[0].id });
  await mutate(db, "createReservation", { clientId: reserver.id, workId: work.id });
  const openLoan = (await snapshot(db)).loans.find((entry) => entry.workId === work.id && !entry.returnedAt);
  await mutate(db, "returnLoan", { loanId: openLoan.id });
  await conflict(mutate(db, "deleteClient", { id: reserver.id }), /empréstimo ou reserva em aberto/u);
  await conflict(mutate(db, "deleteWork", { id: work.id }), /empréstimos ou reservas ativos/u);

  const reservation = (await snapshot(db)).reservations.find((entry) => entry.workId === work.id);
  await mutate(db, "cancelReservation", { id: reservation.id });
  await mutate(db, "deleteClient", { id: reserver.id });
  await mutate(db, "deleteWork", { id: work.id });
  const archived = await snapshot(db);
  assert.equal(archived.clients.find((entry) => entry.id === reserver.id).archived, true);
  assert.equal(archived.works.find((entry) => entry.id === work.id).archived, true);
  assert.equal(archived.reservations.find((entry) => entry.id === reservation.id).status, "cancelled");
  assert.ok(archived.loans.find((entry) => entry.id === openLoan.id).returnedAt);
});

test("adding and removing copies preserves codes, availability and prior loan history", async (t) => {
  const db = database(t);
  const client = await createClient(db);
  const work = await createWork(db, 2);
  const item = work.items[0];
  await mutate(db, "createLoan", { clientId: client.id, itemId: item.id });
  const loan = (await snapshot(db)).loans.find((entry) => entry.itemId === item.id);
  await mutate(db, "returnLoan", { loanId: loan.id });
  await conflict(mutate(db, "returnLoan", { loanId: loan.id }), /já foi devolvido/u);
  await mutate(db, "removeItem", { itemId: item.id, reason: "obsoleto" });
  await mutate(db, "addCopies", { workId: work.id, quantity: 2 });

  const state = await snapshot(db);
  const updatedWork = state.works.find((entry) => entry.id === work.id);
  assert.equal(updatedWork.items.length, 4);
  assert.equal(new Set(updatedWork.items.map((entry) => entry.code)).size, 4);
  assert.equal(updatedWork.items.filter((entry) => entry.status === "available").length, 3);
  assert.equal(updatedWork.items.find((entry) => entry.id === item.id).status, "removed");
  assert.equal(updatedWork.items.find((entry) => entry.id === item.id).reason, "obsoleto");
  assert.ok(state.loans.find((entry) => entry.id === loan.id).returnedAt);
  await conflict(mutate(db, "createLoan", { clientId: client.id, itemId: item.id }), /não está disponível/u);
  await conflict(mutate(db, "removeItem", { itemId: item.id, reason: "danificado" }), /Não foi possível concluir/u);
});

test("editing client and work data persists, while archived records remain in history and cannot be lent", async (t) => {
  const db = database(t);
  const client = await createClient(db);
  const work = await createWork(db);
  await mutate(db, "updateClient", { ...client, name: "Cliente atualizado", phone: "(61) 98888-7777" });
  await mutate(db, "updateWork", { ...work, title: "Título atualizado", publisher: "Editora teste", year: 2026, type: "revista" });
  let state = await snapshot(new NodeD1(db.database));
  assert.equal(state.clients.find((entry) => entry.id === client.id).phone, "(61) 98888-7777");
  const editedWork = state.works.find((entry) => entry.id === work.id);
  assert.equal(editedWork.title, "Título atualizado");
  assert.equal(editedWork.type, "revista");
  assert.equal(editedWork.year, 2026);

  await mutate(db, "createLoan", { clientId: client.id, itemId: work.items[0].id });
  const loan = (await snapshot(db)).loans.find((entry) => entry.workId === work.id);
  await mutate(db, "returnLoan", { loanId: loan.id });
  await mutate(db, "deleteClient", { id: client.id });
  await mutate(db, "deleteWork", { id: work.id });
  state = await snapshot(db);
  assert.ok(state.clients.find((entry) => entry.id === client.id).archived);
  assert.ok(state.works.find((entry) => entry.id === work.id).archived);
  assert.ok(state.loans.find((entry) => entry.id === loan.id).returnedAt);
  await conflict(mutate(db, "createLoan", { clientId: client.id, itemId: work.items[0].id }), /Cliente não encontrado/u);
});

test("records survive closing and reopening a file database without reseeding or losing history", async () => {
  const directory = mkdtempSync(join(tmpdir(), "sisbiblio-library-test-"));
  const filename = join(directory, "library.sqlite");
  let connection;
  try {
    connection = new DatabaseSync(filename);
    connection.exec("PRAGMA foreign_keys=ON");
    connection.exec(schemaSql);
    const db = new NodeD1(connection);
    const client = await createClient(db, "Cliente persistente");
    const work = await createWork(db);
    await mutate(db, "createLoan", { clientId: client.id, itemId: work.items[0].id });
    const before = await snapshot(db);
    connection.close();
    connection = new DatabaseSync(filename);
    connection.exec("PRAGMA foreign_keys=ON");
    const after = await snapshot(new NodeD1(connection));
    assert.deepEqual(after, before);
    assert.ok(after.loans.some((entry) => entry.clientId === client.id && !entry.returnedAt));
  } finally {
    if (connection) connection.close();
    // Only the explicitly created temporary database files are removed.
    for (const suffix of ["", "-journal", "-wal", "-shm"]) {
      const path = `${filename}${suffix}`;
      if (existsSync(path)) unlinkSync(path);
    }
    rmdirSync(directory);
  }
});
