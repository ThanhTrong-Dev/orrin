// Schema cho đăng nhập và phiên xem thử
import { z } from "zod";

export const loginBody = z.strictObject({
  email: z.string({ error: "Enter your email." }).trim().toLowerCase().max(254, "Email is too long.")
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email."),
  password: z.string({ error: "Enter your password." }).min(1, "Enter your password.").max(200, "Password is too long."),
});

export const previewBody = z.strictObject({
  role: z.enum(["owner", "student"], { error: "Role must be owner or student." }),
});
