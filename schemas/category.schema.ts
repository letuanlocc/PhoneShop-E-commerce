import { z } from "zod";

export const categorySchema  = z.object({
    name: z.string()
        .trim()
        .min(1, "Category phải có ít nhất 1 ký tự")
        .max(20, "Category tối đa 20 ký tự"),
})