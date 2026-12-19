import {expect, describe, test, beforeEach, afterEach, vi } from "vitest";
import app from "../../app.js";
import request from "supertest";
import { createTestTokenUser} from "../helpers/auth.js";
import { createCsrfAgent } from "../helpers/csrf.js";

let originalJwtSecret: string | undefined;
let csrfAgent: Awaited<ReturnType<typeof createCsrfAgent>>;


describe("Test role", () => {
    beforeEach(async () => {
        csrfAgent = await createCsrfAgent();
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

        const addResponse = await csrfAgent
            .post('/api/admin/products')
            .set("Cookie", `token=${token}`)

        expect(addResponse.status).toBe(403);
        expect(addResponse.text).toBe("Access denied")

    })
    
    test("Test protected router", async() =>{

        const addResponse = await csrfAgent
            .post('/api/cart/')
        expect(addResponse.status).toBe(302);
        expect(addResponse .headers.location).toBe("/login");

    })
})
