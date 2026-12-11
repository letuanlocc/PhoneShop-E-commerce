import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../app.js";
import request from "supertest";
import User from "../../models/User.js";
import { Op } from 'sequelize'
import { createTestTokenAdmin } from "../helpers/auth.js";
import * as productAdminService from '../../services/productAdminService.js';
import 'dotenv/config'; 
import { sequelize, Product, ProductDescription } from '../../models/index.js';
let originalJwtSecret: string | undefined;

describe("Test get product", () =>  {
    beforeEach(() => {
            originalJwtSecret = process.env.JWT_SECRET;
        });

        afterEach(async() => {
            vi.restoreAllMocks();
            if (originalJwtSecret === undefined) {
                delete process.env.JWT_SECRET;
            } else {
                process.env.JWT_SECRET = originalJwtSecret;
            }
        })
    test("Test Get product successfully", async() => {
        const token = createTestTokenAdmin()

        const record = await request(app)
                .get('/api/admin/products/4')
                .set('Cookie', `token=${token}`)
        expect(record.status).toBe(200)
    })
})