import z from "zod";

export const PasswordSchema = z
  .string()
  .min(8, "Password must have a minimum length of 8")
  .regex(/[A-Z]/, "Password must contain an uppercase letter")
  .regex(/[a-z]/, "Password must contain a lowercase letter")
  .regex(/\d/, "Password must contain a number")
  .regex(/[^A-Za-z0-9]/, "Password must contain a symbol");


export type PasswordType = z.infer<typeof PasswordSchema>