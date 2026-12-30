import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { Address } from "../../models/index.js";
import { createCsrfAgent } from "../helpers/csrf.js";
import { setupAddressFixture } from "./helper/addresses.js";

const addressCases = [
    {
        label: "PATCH /api/me/addresses/:id",
        method: "patch" as const,
        body: { is_default: true },
    },
    {
        label: "DELETE /api/me/addresses/:id",
        method: "delete" as const,
    },
];

describe("IDOR - /api/me/addresses", () => {
    let csrfAgent: Awaited<ReturnType<typeof createCsrfAgent>>;
    let fixture: Awaited<ReturnType<typeof setupAddressFixture>>;

    beforeAll(async () => {
        csrfAgent = await createCsrfAgent();
    });

    beforeEach(async () => {
        fixture = await setupAddressFixture();
    });

    afterEach(async () => {
        await fixture.cleanup();
    });

    test.each(addressCases)(
        "User A cannot access User B's address via $label (404)",
        async ({ method, body }) => {
            const req = csrfAgent[method](`/api/me/addresses/${fixture.addressBId}`).set(
                "Cookie",
                `token=${fixture.tokenA}`
            );
            
            const response = body ? await req.send(body) : await req;

            expect(response.status).toBe(404);
            const address = await Address.findByPk(fixture.addressBId);
            expect(address).not.toBeNull();
            expect(address?.is_default).toBe(false);
        }
    );
});
