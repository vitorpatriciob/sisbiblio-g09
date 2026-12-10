import test from "node:test";
import assert from "node:assert/strict";
import {
  ValidationError, requiredText, optionalText, validCPF, email, integer,
  workType, coverColor, parseClient, parseWork,
} from "../lib/validation.ts";

const invalid = (fn) => assert.throws(fn, ValidationError);

test("CPF accepts the canonical and formatted representations without losing digits", () => {
  assert.equal(validCPF("52998224725"), "52998224725");
  assert.equal(validCPF("529.982.247-25"), "52998224725");
  assert.equal(validCPF(" 111.444.777-35 "), "11144477735");
});

test("CPF rejects an incorrect first or second check digit and repeated sequences", () => {
  for (const value of ["52998224735", "52998224724", "00000000000", "11111111111", "99999999999"]) {
    invalid(() => validCPF(value));
  }
});

test("CPF does not strip arbitrary characters or truncate long values into a valid CPF", () => {
  for (const value of ["x52998224725", "529.982.247-25x", "529982247250", "529-982-247-25", "5299822472", "529 982 247 25", "", null, 52998224725, {}]) {
    invalid(() => validCPF(value));
  }
});

test("required text normalizes whitespace and accepts accented names", () => {
  assert.equal(requiredText("  Ana\t  Luísa\n da Silva  ", "Nome"), "Ana Luísa da Silva");
  assert.equal(requiredText("José", "Nome", 4), "José");
  for (const value of [" ", undefined, null, 123, {}, ["Ana"]]) invalid(() => requiredText(value, "Nome"));
  invalid(() => requiredText("Maria", "Nome", 4));
  invalid(() => requiredText("Ana\u0000Silva", "Nome"));
});

test("optional text handles absent values and enforces its limit", () => {
  assert.equal(optionalText(undefined, "Telefone"), "");
  assert.equal(optionalText(null, "Telefone"), "");
  assert.equal(optionalText("   ", "Telefone"), "");
  assert.equal(optionalText("  (61) 99999-0000  ", "Telefone", 30), "(61) 99999-0000");
  invalid(() => optionalText("x".repeat(31), "Telefone", 30));
  invalid(() => optionalText(false, "Telefone"));
});

test("email is optional but validates populated addresses", () => {
  assert.equal(email(undefined), "");
  assert.equal(email("  Ana.Silva@example.com  "), "Ana.Silva@example.com");
  for (const value of ["ana", "ana@", "ana@example", "ana @example.com", "a@@example.com", 123]) invalid(() => email(value));
});

test("integer accepts boundaries and decimal digit strings", () => {
  assert.equal(integer(1, "Cópias", 1, 50), 1);
  assert.equal(integer(50, "Cópias", 1, 50), 50);
  assert.equal(integer(" 002 ", "Cópias", 1, 50), 2);
  assert.equal(integer(0, "Quantidade", 0, 50), 0);
});

test("integer rejects coercion, fractions, unsafe values and out-of-range quantities", () => {
  for (const value of [true, false, null, undefined, "", " ", [], {}, "2.5", 2.5, Infinity, NaN, "1e1", "0x10", "12px", "-1", 0, 51, Number.MAX_SAFE_INTEGER + 1]) {
    invalid(() => integer(value, "Cópias", 1, 50));
  }
});

test("work type defaults only when omitted", () => {
  assert.equal(workType(undefined), "livro");
  assert.equal(workType("livro"), "livro");
  assert.equal(workType("revista"), "revista");
  for (const value of [null, "", "Livro", "jornal", 1]) invalid(() => workType(value));
});

test("cover colors must be six-digit hexadecimal literals", () => {
  assert.equal(coverColor(undefined), "#315c51");
  assert.equal(coverColor(""), "#315c51");
  assert.equal(coverColor(" #ABCDEF "), "#abcdef");
  for (const value of ["red", "#fff", "#ffffff00", "url(javascript:alert(1))", 123]) invalid(() => coverColor(value));
});

test("client parsing validates CPF and optional fields without changing identity data", () => {
  assert.deepEqual(parseClient({name: "  Maria   Souza ", cpf: "529.982.247-25"}), {
    name: "Maria Souza", cpf: "52998224725", email: "", phone: "",
  });
  invalid(() => parseClient({name: "Maria", cpf: "00000000000"}));
  invalid(() => parseClient({name: "Maria", cpf: "52998224725", phone: "x".repeat(31)}));
  invalid(() => parseClient(null));
});

test("work parsing supplies optional defaults and validates numeric years", () => {
  assert.deepEqual(parseWork({title: " Dom   Casmurro ", author: " Machado de Assis "}), {
    title: "Dom Casmurro", author: "Machado de Assis", type: "livro", publisher: "",
    year: null, category: "", description: "", coverColor: "#315c51",
  });
  assert.equal(parseWork({title: "Revista", author: "Equipe editorial", type: "revista", year: "2026"}).year, 2026);
  assert.equal(parseWork({title: "Livro", author: "Autor", year: " "}).year, null);
  for (const year of [999, 2101, 2026.5, true, "2026.0"]) invalid(() => parseWork({title: "Livro", author: "Autor", year}));
  invalid(() => parseWork({title: "", author: "Autor"}));
  invalid(() => parseWork({title: "Livro", author: ""}));
  invalid(() => parseWork({title: "Livro", author: "Autor", type: null}));
});
