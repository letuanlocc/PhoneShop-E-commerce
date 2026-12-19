import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../../app.js";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { createTestTokenAdmin } from "../../helpers/auth.js";
import * as categoryService from '../../../services/categoryService.js';
import 'dotenv/config'; 
import {  Category} from '../../../models/index.js';
import { createCsrfAgent } from "../../helpers/csrf.js";

let originalJwtSecret: string | undefined;
let csrfAgent: Awaited<ReturnType<typeof createCsrfAgent>>;


const mockCategory = {
    name: 'testVi',
};

let createdCategoryId: number | undefined;

describe("Test category", () => {
    beforeEach(async () => {
        csrfAgent = await createCsrfAgent();
        originalJwtSecret = process.env.JWT_SECRET;
    });

    afterEach(async() => {
        vi.restoreAllMocks();
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
        if ( createdCategoryId !== undefined) {
            await Category.destroy({ where: { id:  createdCategoryId} });
             createdCategoryId = undefined;
        }
    })

    test("Test add category with data valid", async() =>{
        const category = await categoryService.createCategory(mockCategory.name)

        createdCategoryId = category .id;

        expect(category.id).toBeDefined();
        expect(category.name).toBe('testVi');
        const savedCategory = await Category.findByPk(category.id);
        expect( savedCategory ).not.toBeNull();
    })

    test("Test add category successfully through admin route", async() => {
        const name = `cat-${randomUUID().slice(0, 8)}`;
        const token = createTestTokenAdmin();

        const response = await csrfAgent
            .post('/api/admin/categories')
            .set('Cookie', `token=${token}`)
            .send({ name });

        expect(response.status).toBe(201);
        expect(response.body.data.name).toBe(name);

        createdCategoryId = response.body.data.id;
        const savedCategory = await Category.findByPk(createdCategoryId);
        expect(savedCategory?.name).toBe(name);
    })

    test("Test add category with data invalid", async() =>{
        const token = createTestTokenAdmin()

        const record = await csrfAgent
            .post('/api/admin/categories')
            .set('Cookie', `token=${token}`)
            .send('')
        console.log(record.status);
        console.log(record.body);
        console.log(record.headers.location);
        expect(record.status).toBe(400);
    })
})