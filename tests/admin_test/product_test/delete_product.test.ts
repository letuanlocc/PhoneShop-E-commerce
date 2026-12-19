import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../../app.js";
import request from "supertest";
import { randomUUID } from 'node:crypto';
import { createTestTokenAdmin } from "../../helpers/auth.js";
import { Product } from '../../../models/index.js';
import { createCsrfAgent } from "../../helpers/csrf.js";


const mockProduct = {
    name: 'delete product test',
    price: '30000000.00',
    stock: 10,
    category_id: null
};

let originalJwtSecret: string | undefined;
let productIdValid: number;
let csrfAgent: Awaited<ReturnType<typeof createCsrfAgent>>;

describe("Test delete product", () => {
    beforeEach(async () => {
        csrfAgent = await createCsrfAgent();
        originalJwtSecret = process.env.JWT_SECRET;
        const productValid = await Product.create({
            name: 'Delete product test',
            slug: `delete-product-test-${randomUUID()}`,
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

    test("Test delete with have product", async() => {
        const token = createTestTokenAdmin()

        const deleteValid = await csrfAgent
            .delete(`/api/admin/products/${productIdValid}`)
            .set('Cookie', `token=${token}`)

        expect(deleteValid.status).toBe(200)
        const deletedProduct = await Product.findByPk(productIdValid);
        expect(deletedProduct).toBeNull();
    })

    test("Test delete with have no product", async() => {
        const token = createTestTokenAdmin()

        const productIdFake = 999999999;

        const deleteValid = await csrfAgent
            .delete(`/api/admin/products/${productIdFake}`)
            .set('Cookie', `token=${token}`)

        expect(deleteValid.status).toBe(404)
        const deletedProduct = await Product.findByPk(productIdValid);
        expect(deletedProduct).not.toBeNull()

    })
})