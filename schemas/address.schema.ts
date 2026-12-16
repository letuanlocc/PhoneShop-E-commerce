
import { z } from 'zod';

export const addressSchema = z.object({
    name: z.string()
        .trim()
        .min(1, 'Product name is required')
        .max(30, 'Product name must not exceed 30 characters'),
    phone: z.string()
        .trim()
        .regex(/^0\d{9}$/, 'Phone must contain 10 digits and start with 0'),
    address: z.string()
        .trim()
        .min(5, 'Address must contain at least 5 characters')
        .max(255, 'Address must not exceed 255 characters')
});

export type addressInput = z.infer<typeof addressSchema >;
