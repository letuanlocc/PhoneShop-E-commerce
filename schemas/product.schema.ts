
import { z } from 'zod';

const numberFromFormValue = (value: unknown) =>
    typeof value === 'string' && value.trim() !== '' ? Number(value) : value;

export const productSchema = z.object({
    name: z.string()
        .trim()
        .min(1, 'Product name is required')
        .max(150, 'Product name must not exceed 150 characters'),

    slug: z.string()
        .trim()
        .min(1, 'Slug is required')
        .max(200, 'Slug must not exceed 200 characters')
        .nullable()
        .optional(),

    price: z.union([
        z.number(),
        z.string()
    ]).refine(value => {
        const price = Number(value);
        return Number.isFinite(price) && price > 0;
    }, 'Price must be a positive number'),

    stock: z.preprocess(
        numberFromFormValue,
        z.number()
            .int('Stock must be an integer')
            .min(0, 'Stock cannot be negative')
    ),

    specifications: z.union([
        z.string(),
        z.record(z.string(), z.unknown())
    ]).nullable().optional(),

    image_url: z.string()
        .max(255)
        .nullable()
        .optional(),

    public_id: z.string()
        .max(255)
        .nullable()
        .optional(),

    category_id: z.preprocess(
        numberFromFormValue,
        z.number().int().nullable().optional()
    )
});

export type ProductInput = z.infer<typeof productSchema>;
