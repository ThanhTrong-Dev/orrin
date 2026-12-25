// Schema cho đặt hàng, mã giảm giá và form học thử (REFACTOR.md 3.3).
// Front-end chỉ gửi slug + số lượng; giá luôn do server lấy từ database. Thông tin thẻ không bao giờ gửi lên.
import { z } from "zod";
import { MAX_QTY } from "../config/shop.js";

const text = (label, max) => z.string({ error: `Enter your ${label}.` }).trim()
  .min(1, `Enter your ${label}.`).max(max, `${label[0].toUpperCase() + label.slice(1)} is too long.`);

const email = z.string({ error: "Enter your email." }).trim().toLowerCase().max(254, "Email is too long.")
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter an email like you@example.com.");

export const COUNTRIES = ["United States", "Canada", "United Kingdom", "Germany", "France", "Australia", "Vietnam"];

const code = z.string().trim().toUpperCase().max(40, "This code isn’t valid.");

export const orderBody = z.strictObject({
  email,
  phone: z.string().trim().regex(/^[0-9+()\-. ]{6,20}$/, "Use numbers only, or leave it empty.").optional().or(z.literal("")),
  firstName: text("first name", 60),
  lastName: text("last name", 60),
  address: text("street and house number", 120),
  city: text("city", 60),
  zip: z.string({ error: "Enter your ZIP code." }).trim().regex(/^[A-Za-z0-9 -]{3,10}$/, "Enter your ZIP code."),
  country: z.enum(COUNTRIES, { error: "Choose a country from the list." }),
  discountCode: code.optional().or(z.literal("")),
  items: z.array(z.strictObject({
    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Unknown product.").max(80),
    qty: z.number({ error: "Quantity must be a number." }).int("Quantity must be a whole number.").min(1, "Quantity must be at least 1.").max(MAX_QTY, `Max ${MAX_QTY} of one item.`),
    color: z.string().trim().max(20).optional(),
  }), { error: "Your cart is empty." }).min(1, "Your cart is empty.").max(30, "Too many different items in one order."),
});

export const discountBody = z.strictObject({
  code: code.min(1, "Enter a code first."),
});

export const signupBody = z.strictObject({
  name: z.string({ error: "Enter your first name." }).trim().min(1, "Enter your first name.").max(60, "Name is too long."),
  email,
  tips: z.boolean().optional().default(false),
});
