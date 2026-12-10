/** Shared validation for the library API. Values remain plain text. */
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

function text(value: unknown, label: string, max: number, required: boolean): string {
  if (value === undefined || value === null) {
    if (!required) return "";
    throw new ValidationError(`${label} é obrigatório.`);
  }
  if (typeof value !== "string") {
    throw new ValidationError(`${label} deve ser um texto válido.`);
  }
  const result = value.trim().replace(/\s+/gu, " ");
  if (!result && required) throw new ValidationError(`${label} é obrigatório.`);
  if (result.length > max) {
    throw new ValidationError(`${label} deve ter no máximo ${max} caracteres.`);
  }
  // Null and non-whitespace control bytes cannot form meaningful text fields.
  if (/[\u0000-\u0008\u000e-\u001f\u007f]/u.test(result)) {
    throw new ValidationError(`${label} contém caracteres inválidos.`);
  }
  return result;
}

export function requiredText(value: unknown, label: string, max = 120): string {
  return text(value, label, max, true);
}

export function optionalText(value: unknown, label: string, max = 240): string {
  return text(value, label, max, false);
}

export function validCPF(value: unknown): string {
  if (typeof value !== "string") {
    throw new ValidationError("Informe um CPF válido com 11 dígitos.");
  }
  const input = value.trim();
  if (input.length > 14 || !/^(?:\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/u.test(input)) {
    throw new ValidationError("Informe um CPF válido com 11 dígitos.");
  }
  const digits = input.replace(/[.-]/gu, "");
  if (/^(\d)\1{10}$/u.test(digits)) {
    throw new ValidationError("CPF inválido. Confira os dígitos informados.");
  }
  for (const length of [9, 10]) {
    let sum = 0;
    for (let i = 0; i < length; i++) sum += Number(digits[i]) * (length + 1 - i);
    const remainder = (sum * 10) % 11;
    const expected = remainder === 10 ? 0 : remainder;
    if (expected !== Number(digits[length])) {
      throw new ValidationError("CPF inválido. Confira os dígitos informados.");
    }
  }
  return digits;
}

export function email(value: unknown): string {
  const result = optionalText(value, "E-mail", 254);
  if (result && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(result)) {
    throw new ValidationError("Informe um e-mail válido.");
  }
  return result;
}

export function integer(value: unknown, label: string, min: number, max: number): number {
  let result: number;
  if (typeof value === "number") {
    result = value;
  } else if (typeof value === "string" && /^\d+$/u.test(value.trim())) {
    result = Number(value.trim());
  } else {
    throw new ValidationError(`${label} deve ser um número inteiro entre ${min} e ${max}.`);
  }
  if (!Number.isSafeInteger(result) || result < min || result > max) {
    throw new ValidationError(`${label} deve ser um número inteiro entre ${min} e ${max}.`);
  }
  return result;
}

export function workType(value: unknown): "livro" | "revista" {
  if (value === undefined) return "livro";
  if (value !== "livro" && value !== "revista") {
    throw new ValidationError("O tipo da obra deve ser livro ou revista.");
  }
  return value;
}

export function coverColor(value: unknown): string {
  if (value === undefined || value === null || value === "") return "#315c51";
  if (typeof value !== "string" || !/^#[0-9a-f]{6}$/iu.test(value.trim())) {
    throw new ValidationError("Escolha uma cor de capa válida.");
  }
  return value.trim().toLowerCase();
}

function ensurePayload(value: Record<string, unknown>): void {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ValidationError("Os dados enviados são inválidos.");
  }
}

export function parseClient(payload: Record<string, unknown>): {
  name: string;
  cpf: string;
  email: string;
  phone: string;
} {
  ensurePayload(payload);
  return {
    name: requiredText(payload.name, "Nome", 120),
    cpf: validCPF(payload.cpf),
    email: email(payload.email),
    phone: optionalText(payload.phone, "Telefone", 30),
  };
}

export function parseWork(payload: Record<string, unknown>): {
  title: string;
  author: string;
  type: "livro" | "revista";
  publisher: string;
  year: number | null;
  category: string;
  description: string;
  coverColor: string;
} {
  ensurePayload(payload);
  const hasYear = payload.year !== undefined && payload.year !== null &&
    !(typeof payload.year === "string" && payload.year.trim() === "");
  return {
    title: requiredText(payload.title, "Título", 160),
    author: requiredText(payload.author, "Autor", 120),
    type: workType(payload.type),
    publisher: optionalText(payload.publisher, "Editora", 120),
    year: hasYear ? integer(payload.year, "Ano", 1000, 2100) : null,
    category: optionalText(payload.category, "Categoria", 60),
    description: optionalText(payload.description, "Descrição", 2000),
    coverColor: coverColor(payload.coverColor),
  };
}
