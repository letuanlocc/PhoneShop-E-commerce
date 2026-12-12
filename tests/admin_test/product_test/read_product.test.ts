import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../../app.js";
import request from "supertest";
import { randomUUID } from 'node:crypto';
import { createTestTokenAdmin } from "../../helpers/auth.js";
import { Product } from '../../../models/index.js';
let originalJwtSecret: string | undefined;
let productId: number;

describe("Test get product", () =>  {
    beforeEach(async () => {
        originalJwtSecret = process.env.JWT_SECRET;
        const product = await Product.create({
            name: 'Read product test',
            slug: `read-product-test-${randomUUID()}`,
            price: '1000000.00',
            stock: 1,
            category_id: null
        });
        productId = product.id;
    });

    afterEach(async() => {
        vi.restoreAllMocks();
        await Product.destroy({ where: { id: productId } });
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
    });
    test("Test Get product successfully", async() => {
        const token = createTestTokenAdmin()

        const record = await request(app)
                .get(`/api/admin/products/${productId}`)
                .set('Cookie', `token=${token}`)
        expect(record.status).toBe(200)
    })
})