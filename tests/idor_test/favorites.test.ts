import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { createCsrfAgent } from "../helpers/csrf.js";
import { setupFavoriteFixture } from "./helper/favorites.js";

describe("IDOR - /api/me/favorite", () => {
    let csrfAgent: Awaited<ReturnType<typeof createCsrfAgent>>;
    let fixture: Awaited<ReturnType<typeof setupFavoriteFixture>>;

    beforeAll(async () => {
        csrfAgent = await createCsrfAgent();
    });

    beforeEach(async () => {
        fixture = await setupFavoriteFixture();
    });

    afterEach(async () => {
        await fixture.cleanup();
    });

    test("User A cannot read User B's favorites via GET /api/me/favorite", async () => {
        const response = await csrfAgent
            .get("/api/me/favorite")
            .set("Cookie", `token=${fixture.tokenA}`);

        expect(response.status).toBe(200);
        expect(response.body.productIds).not.toContain(fixture.productBId);
    });
});
