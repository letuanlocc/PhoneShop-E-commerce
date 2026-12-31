import { z } from "zod";

export const addCartItemSchema = z.object({
    productId: z
        .number("Mã sản phẩm không hợp lệ")
        .int("Mã sản phẩm không hợp lệ")
        .positive("Mã sản phẩm không hợp lệ"),
    quantity: z
        .number("Số lượng phải là số nguyên dương")
        .int("Số lượng phải là số nguyên dương")
        .positive("Số lượng phải là số nguyên dương"),
});

export const updateCartItemSchema = z.object({
    quantity: z
        .number("Số lượng không hợp lệ")
        .int("Số lượng không hợp lệ")
        .min(0, "Số lượng không hợp lệ"),
});
