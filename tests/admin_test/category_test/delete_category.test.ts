import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../../app.js";
import request from "supertest";
import User from "../../../models/User.js";
import { Op } from 'sequelize'
import { createTestTokenAdmin } from "../../helpers/auth.js";
import * as categoryService from '../../../services/categoryService.js';
import 'dotenv/config'; 
import {  Category} from '../../../models/index.js';

let originalJwtSecret: string | undefined;
let categoryIdValid: number;

describe("Test delete product", () => {
    beforeEach(async () => {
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

        const deleteValid = await request(app)
            .delete(`/api/admin/categories/${categoryIdValid}`)
            .set('Cookie', `token=${token}`)

        expect(deleteValid.status).toBe(200)
        const deletedProduct = await Category.findByPk(categoryIdValid);
        expect(deletedProduct).toBeNull();
    })

    test("Test delete category with have no category", async() => {
        const token = createTestTokenAdmin()
        const fakeId = 999999999
        const deleteValid = await request(app)
            .delete(`/api/admin/categories/${fakeId}`)
            .set('Cookie', `token=${token}`)

        expect(deleteValid.status).toBe(404)
        const deletedProduct = await Category.findByPk(fakeId);
        expect(deletedProduct).toBeNull();
    })
})