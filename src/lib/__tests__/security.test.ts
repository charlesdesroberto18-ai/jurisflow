// Testes das partes críticas de segurança. Rodar com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { safeRedirectPath } from "../safe-redirect.ts";
import { loginSchema, passwordRules, resetPasswordSchema, signupSchema } from "../validation/auth.ts";

test("safeRedirectPath aceita caminhos internos", () => {
  assert.equal(safeRedirectPath("/processos?status=ativo"), "/processos?status=ativo");
  assert.equal(safeRedirectPath("/dashboard"), "/dashboard");
});

test("safeRedirectPath bloqueia redirecionamento para outro site", () => {
  for (const evil of ["https://evil.com", "//evil.com", "/\\evil.com", "/\tevil", "javascript:alert(1)", "", null, 42]) {
    assert.equal(safeRedirectPath(evil), "/dashboard", `deveria bloquear ${String(evil)}`);
  }
});

test("senha exige 8+ caracteres, letra e número", () => {
  assert.equal(passwordRules.safeParse("abc12345").success, true);
  assert.equal(passwordRules.safeParse("curta1").success, false);
  assert.equal(passwordRules.safeParse("somenteletras").success, false);
  assert.equal(passwordRules.safeParse("12345678").success, false);
  assert.equal(passwordRules.safeParse("a1".repeat(40)).success, false); // > 72
});

test("login normaliza o e-mail e rejeita formato inválido", () => {
  const ok = loginSchema.safeParse({ email: "  Ana@Exemplo.COM ", password: "x" });
  assert.equal(ok.success, true);
  assert.equal(ok.success && ok.data.email, "ana@exemplo.com");
  assert.equal(loginSchema.safeParse({ email: "nao-e-email", password: "x" }).success, false);
});

test("cadastro exige confirmação de senha idêntica", () => {
  const base = { fullName: "Ana Moreira", email: "ana@exemplo.com", password: "abc12345" };
  assert.equal(signupSchema.safeParse({ ...base, confirmPassword: "abc12345" }).success, true);
  const bad = signupSchema.safeParse({ ...base, confirmPassword: "outra123" });
  assert.equal(bad.success, false);
  assert.deepEqual(!bad.success && bad.error.issues[0].path, ["confirmPassword"]);
});

test("redefinição de senha segue as mesmas regras", () => {
  assert.equal(resetPasswordSchema.safeParse({ password: "nova1234", confirmPassword: "nova1234" }).success, true);
  assert.equal(resetPasswordSchema.safeParse({ password: "fraca", confirmPassword: "fraca" }).success, false);
});
