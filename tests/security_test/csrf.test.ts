import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../app.js";
import request from "supertest";
import User from "../../models/User.js";
import { Op } from 'sequelize'
import { createTestToken } from "../helpers/auth.js";
import * as cartService from "../../services/cartService.js";
import jwt from "jsonwebtoken";
import 'dotenv/config'; 
import { randomUUID } from 'node:crypto';
import { createCsrfAgent } from "../helpers/csrf.js";
import {  Category} from '../../models/index.js';
import { createTestTokenAdmin } from "../helpers/auth.js";

let csrfAgent: Awaited<ReturnType<typeof createCsrfAgent>>;
let csrfAgentA: Awaited<ReturnType<typeof createCsrfAgent>>;
let csrfAgentB: Awaited<ReturnType<typeof createCsrfAgent>>;
let originalJwtSecret: string | undefined;
let createdCategoryId: number | undefined;

const mockCategory = {
    name: 'testVi',
};


describe("Test csrf", () => {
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
    test("A lack of token", async() => {
        const name = `cat-${randomUUID().slice(0, 8)}`;
        const token = createTestTokenAdmin();

        const agentA = request.agent(app);
        const responseA = await agentA.get("/csrf-token");
        const tokenA = responseA.body.token;

        const response = await agentA
            .post('/api/admin/categories')
            .set('Cookie', `token=${token}`)
            .send({ name });

        expect(response.status).toBe(403);
    })

    test("Wrong token", async() => {
        const name = `cat-${randomUUID().slice(0, 8)}`;
        const token = createTestTokenAdmin();

        const response = await request(app)
            .post('/api/admin/categories')
            .set('Cookie', `token=${token}`)
            .set("x-csrf-token", "test123")
            .send({ name });

        expect(response.status).toBe(403);
    })

    test("should reject CSRF token from another session", async () => {
        const name = `cat-${randomUUID().slice(0, 8)}`;
        const jwt = createTestTokenAdmin();

        const agentB = await createCsrfAgent();
        const agentA = request.agent(app);

        const responseA = await agentA.get("/csrf-token");
        const tokenA = responseA.body.token;

        const response = await agentB
        .post('/api/admin/categories')
        .set('Cookie', `token=${jwt}`)
        .set('x-csrf-token', tokenA)
        .send({ name });

        expect(response.status).toBe(403);
    });
})