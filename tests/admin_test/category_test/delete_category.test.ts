import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../../app.js";
import request from "supertest";
import { createTestTokenAdmin } from "../../helpers/auth.js";
import 'dotenv/config'; 
import {  Category} from '../../../models/index.js';
import { createCsrfAgent } from "../../helpers/csrf.js";

let originalJwtSecret: string | undefined;
let categoryIdValid: number;
let csrfAgent: Awaited<ReturnType<typeof createCsrfAgent>>;

describe("Test delete product", () => {
    beforeEach(async () => {
        csrfAgent = await createCsrfAgent();
        originalJwtSecret = process.env.JWT_SECRET;
        const categoryValid = await Category.create({
            name: 'Delete category test',
        });
        categoryIdValid = categoryValid.id;
    });
    afterEach(async() => {
        vi.restoreAllMocks();
        await Category.destroy({ where: { id: categoryIdValid} });
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
    })

    test("Test delete category with have category", async() => {
        const token = createTestTokenAdmin()

        const deleteValid = await csrfAgent
            .delete(`/api/admin/categories/${categoryIdValid}`)
            .set('Cookie', `token=${token}`)

        expect(deleteValid.status).toBe(200)
        const deletedProduct = await Category.findByPk(categoryIdValid);
        expect(deletedProduct).toBeNull();
    })

    test("Test delete category with have no category", async() => {
        const token = createTestTokenAdmin()
        const fakeId = 999999999
        const deleteValid = await csrfAgent
            .delete(`/api/admin/categories/${fakeId}`)
            .set('Cookie', `token=${token}`)

        expect(deleteValid.status).toBe(404)
        const deletedProduct = await Category.findByPk(fakeId);
        expect(deletedProduct).toBeNull();
    })
})