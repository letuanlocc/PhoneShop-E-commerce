import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../../app.js";
import request from "supertest";
import { randomUUID } from 'node:crypto';
import { createTestTokenAdmin } from "../../helpers/auth.js";
import { Product } from '../../../models/index.js';
let originalJwtSecret: string | undefined;
let productId: number;
let productName: string;

describe("Test get product", () =>  {
    beforeEach(async () => {
        originalJwtSecret = process.env.JWT_SECRET;
        productName = `Read product test ${randomUUID()}`;
        const product = await Product.create({
            name: productName,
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

    test("Test list products for the admin table", async() => {
        const token = createTestTokenAdmin();

        const response = await request(app)
            .get('/api/admin/products?page=1')
            .set('Cookie', `token=${token}`);

        expect(response.status).toBe(200);
        expect(response.body.products).toBeInstanceOf(Array);
        expect(response.body.pagination).toMatchObject({
            page: 1,
            totalPages: expect.any(Number)
        });
    })

    test("Test find product by name for the admin form", async() => {
        const token = createTestTokenAdmin();

        const response = await request(app)
            .get(`/api/admin/products?name=${encodeURIComponent(productName)}`)
            .set('Cookie', `token=${token}`);

        expect(response.status).toBe(200);
        expect(response.body.products).toHaveLength(1);
        expect(response.body.products[0].id).toBe(productId);
        expect(response.body.products[0].name).toBe(productName);
    })
})