import { describe, expect, test } from "vitest";
import request from "supertest";
import app from "../../app.js";

const protectedWebRoutes = [
    "/cart",
    "/checkout",
    "/profile",
    "/admin",
];

describe("Web unauthenticated access", () => {
    test.each(protectedWebRoutes)(
        "GET %s without token redirects to /login",
        async (path) => {
            const response = await request(app).get(path);

            expect(response.status).toBe(302);
            expect(response.headers.location).toBe("/login");
        }
    );
});
