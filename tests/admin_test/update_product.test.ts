import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../app.js";
import request from "supertest";
import { randomUUID } from 'node:crypto';
import { createTestTokenAdmin } from "../helpers/auth.js";
import { Product } from '../../models/index.js';

const mockProduct = {
    name: 'Updated product test',
    price: '30000000.00',
    stock: 10,
    category_id: null
};

let originalJwtSecret: string | undefined;
let productId: number;


describe("Test Update Products", () => {
     beforeEach(async () => {
        originalJwtSecret = process.env.JWT_SECRET;
        const product = await Product.create({
            name: 'Update product test',
            slug: `update-product-test-${randomUUID()}`,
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
    })
    test("Test update with data valid", async() => {
        const token = createTestTokenAdmin()

        const updateValid = await request(app)
            .patch(`/api/admin/products/${productId}`)
            .set('Cookie', `token=${token}`)
            .send(mockProduct)
        expect(updateValid.status).toBe(200)

    })
})