import { z } from "zod";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Informe o e-mail.")
  .max(160, "E-mail muito longo.")
  .pipe(z.email("Informe um e-mail válido."));

export const passwordRules = z
  .string()
  .min(8, "A senha precisa ter pelo menos 8 caracteres.")
  .max(72, "A senha pode ter no máximo 72 caracteres.")
  .regex(/[A-Za-z]/, "A senha precisa ter pelo menos uma letra.")
  .regex(/[0-9]/, "A senha precisa ter pelo menos um número.");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Informe a senha.").max(72),
});

export const signupSchema = z
  .object({
    fullName: z.string().trim().min(3, "Informe seu nome completo.").max(120, "Nome muito longo."),
    officeName: z.string().trim().max(120, "Nome muito longo.").optional().or(z.literal("")),
    email,
    password: passwordRules,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "As senhas não conferem.",
  });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password: passwordRules, confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "As senhas não conferem.",
  });
