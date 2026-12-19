import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../../app.js";
import request from "supertest";
import { randomUUID } from 'node:crypto';
import { createTestTokenAdmin } from "../../helpers/auth.js";
import { Product } from '../../../models/index.js';
import { createCsrfAgent } from "../../helpers/csrf.js";

const mockProduct = {
    name: 'Updated product test',
    price: '30000000.00',
    stock: 10,
    category_id: null
};

const invalidUpdate = {
    ...mockProduct,
    stock: -1
};

let originalJwtSecret: string | undefined;
let productIdValid: number;
let csrfAgent: Awaited<ReturnType<typeof createCsrfAgent>>;


describe("Test Update Products", () => {
     beforeEach(async () => {
        csrfAgent = await createCsrfAgent();
        originalJwtSecret = process.env.JWT_SECRET;
        const productValid = await Product.create({
            name: 'Update product test',
            slug: `update-product-test-${randomUUID()}`,
            price: '1000000.00',
            stock: 1,
            category_id: null
        });
        productIdValid = productValid.id;
    });

    afterEach(async() => {
        vi.restoreAllMocks();
        await Product.destroy({ where: { id: productIdValid} });
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
    })
    test("Test update with data valid", async() => {
        const token = createTestTokenAdmin()

        const updateValid = await csrfAgent
            .patch(`/api/admin/products/${productIdValid}`)
            .set('Cookie', `token=${token}`)
            .send(mockProduct)
        expect(updateValid.status).toBe(200)

    })
    test("Test update without id not valid",async() =>{
        const token = createTestTokenAdmin()

        const productIdFake = 999999999;
        
        const updateValid = await csrfAgent
            .patch(`/api/admin/products/${productIdFake}`)
            .set('Cookie', `token=${token}`)
            .send(mockProduct)
        expect(updateValid.status).toBe(404)

    })


    test("Test update data invalid",async() =>{
        const token = createTestTokenAdmin()

        const updateValid = await csrfAgent
            .patch(`/api/admin/products/${productIdValid}`)
            .set('Cookie', `token=${token}`)
            .send(invalidUpdate)

        expect(updateValid.status).toBe(400)
        const unchangedProduct = await Product.findByPk(productIdValid)
        expect(unchangedProduct?.stock).toBe(1)

    })
})