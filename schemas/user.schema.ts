import { z } from "zod";

export const registerSchema  = z.object({
    username: z.string()
        .min(3, "Username phải có ít nhất 3 ký tự")
        .max(20, "Username tối đa 20 ký tự"),
    email: z.string()
        .email("Email không hợp lệ"),
    password: z.string()
         .min(8, "Password tối thiểu 8 ký tự")
})

export const loginSchema  = z.object({
    email: z.string()
        .email("Email không hợp lệ"),
    password: z.string()
         .min(1, "Password không được để trống")
})
