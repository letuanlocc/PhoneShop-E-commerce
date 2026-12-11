import {expect, describe, test, beforeEach, afterEach, vi } from "vitest";
import app from "../../app.js";
import request from "supertest";
import { createTestTokenUser} from "../helpers/auth.js";

let originalJwtSecret: string | undefined;


describe("Test role", () => {
    beforeEach(() => {
        originalJwtSecret = process.env.JWT_SECRET;

    });
    afterEach(() => {
        vi.restoreAllMocks();
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
    });
    test("Test Role", async() => {
        const token = createTestTokenUser ()

        const addResponse = await request(app)
            .post('/api/admin/products')
            .set("Cookie", `token=${token}`)

        expect(addResponse.status).toBe(403);
        expect(addResponse.text).toBe("Access denied")

    })
    
    test("Test protected router", async() =>{

        const addResponse = await request(app)
            .post('/api/cart/')
        expect(addResponse.status).toBe(302);
        expect(addResponse .headers.location).toBe("/login");

    })
})
