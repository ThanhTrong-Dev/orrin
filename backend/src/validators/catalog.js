// Schema cho tham số của API sản phẩm và khoá học
import { z } from "zod";

export const CATEGORIES = ["sets", "razors", "brushes", "strops", "stones", "care"];
export const SORTS = ["popular", "price_asc", "price_desc"];

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug must be lowercase words joined by dashes.").max(80);

// GET /api/products?category=&sort=&page=&limit=
export const productListQuery = z.strictObject({
  category: z.enum(CATEGORIES, { error: `Category must be one of: ${CATEGORIES.join(", ")}.` }).optional(),
  sort: z.enum(SORTS, { error: `Sort must be one of: ${SORTS.join(", ")}.` }).default("popular"),
  page: z.coerce.number({ error: "Page must be a number." }).int("Page must be a whole number.").min(1, "Page starts at 1.").default(1),
  limit: z.coerce.number({ error: "Limit must be a number." }).int("Limit must be a whole number.").min(1, "Limit must be at least 1.").max(100, "Limit can be at most 100.").default(9),
}, { error: (issue) => (issue.code === "unrecognized_keys" ? `Unknown parameter: ${issue.keys.join(", ")}.` : undefined) });

export const slugParams = z.object({ slug });
