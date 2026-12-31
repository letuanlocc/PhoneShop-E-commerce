import { randomUUID } from "node:crypto";
import { vi } from "vitest";
import 'dotenv/config';
import User from "../../../models/User.js";
import Product from "../../../models/Product.js";
import Order from "../../../models/Order.js";
import * as cartService from "../../../services/cartService.js";
import { createTestToken } from "../../helpers/auth.js";
import { createCsrfAgent } from "../../helpers/csrf.js";

export async function setupCartIsolationFixture(sameProduct: boolean) {
    const csrfAgent = await createCsrfAgent();
    const originalJwtSecret = process.env.JWT_SECRET;
    const suffixA = randomUUID();
    const suffixB = randomUUID();

    const dataUserA = {
        username: `test-userA-update-cart-${suffixA.slice(0, 8)}`,
        email: `${suffixA}@example.com`,
        password: "test-password",
        role: "customer",
    };
    const dataUserB = {
        username: `test-userB-update-cart-${suffixB.slice(0, 8)}`,
        email: `${suffixB}@example.com`,
        password: "test-password",
        role: "customer",
    };

    const userA = await User.create(dataUserA);
    const userB = await User.create(dataUserB);

    const productA = await Product.create({
        name: "testviCartA",
        slug: `test-vi-cart-${randomUUID()}`,
        price: "30000000.00",
        stock: 2,
    });
    const productB = await Product.create({
        name: "testviCartB",
        slug: `test-vi-cart-${randomUUID()}`,
        price: "67000000.00",
        stock: 2,
    });

    const addCartItemA = await cartService.addItem(
        userA.id,
        productA.id,
        1,
        "test-idempotentcy"
    );
    const addCartItemB = await cartService.addItem(
        userB.id,
        sameProduct ? productA.id : productB.id,
        1,
        "test-idempotentcy"
    );

    if (addCartItemA.status !== 201 || typeof addCartItemA.orderId !== "number") {
        throw new Error("Failed to create cart item A");
    }
    if (addCartItemB.status !== 201 || typeof addCartItemB.orderId !== "number") {
        throw new Error("Failed to create cart item B");
    }

    const orderIdValidA = addCartItemA.orderId;
    const orderIdValidB = addCartItemB.orderId;

    const tokenA = createTestToken({ ...dataUserA, userId: userA.id });
    const tokenB = createTestToken({ ...dataUserB, userId: userB.id });

    return {
        csrfAgent,
        tokenA,
        tokenB,
        productIdValidA: productA.id,
        productIdValidB: productB.id,
        orderIdValidA,
        orderIdValidB,
        cleanup: async () => {
            vi.restoreAllMocks();
            await Product.destroy({ where: { id: productA.id } });
            await Product.destroy({ where: { id: productB.id } });
            await User.destroy({ where: { id: userA.id } });
            await User.destroy({ where: { id: userB.id } });
            await Order.destroy({ where: { id: orderIdValidA } });
            await Order.destroy({ where: { id: orderIdValidB } });
            if (originalJwtSecret === undefined) {
                delete process.env.JWT_SECRET;
            } else {
                process.env.JWT_SECRET = originalJwtSecret;
            }
        },
    };
}
