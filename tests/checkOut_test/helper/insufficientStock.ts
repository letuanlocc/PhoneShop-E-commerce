import { randomUUID } from "node:crypto";
import { Op } from "sequelize";
import { vi } from "vitest";
import "dotenv/config";
import User from "../../../models/User.js";
import Product from "../../../models/Product.js";
import Order from "../../../models/Order.js";
import IdempotencyKey from "../../../models/IdempotencyKey.js";
import * as cartService from "../../../services/cartService.js";
import { createTestToken } from "../../helpers/auth.js";
import { createCsrfAgent } from "../../helpers/csrf.js";

export async function setupCheckoutInsufficientFixture() {
    const csrfAgent = await createCsrfAgent();
    const originalJwtSecret = process.env.JWT_SECRET;
    const suffix = randomUUID();
    const dataAddress = {
        name: "Tuanloc",
        phone: "0123456789",
        address: "123 Le Hong Phong",
    };

    const dataUserA = {
        username: `test-user-checkout-a-${suffix.slice(0, 8)}`,
        email: `${suffix}-a@example.com`,
        password: "test-password",
        role: "customer",
    };
    const dataUserB = {
        username: `test-user-checkout-b-${suffix.slice(0, 8)}`,
        email: `${suffix}-b@example.com`,
        password: "test-password",
        role: "customer",
    };

    const userA = await User.create(dataUserA);
    const userB = await User.create(dataUserB);
    const product = await Product.create({
        name: "testviCart",
        slug: `test-vi-cart-${randomUUID()}`,
        price: "30000000.00",
        stock: 2,
    });

    const cartItemA = await cartService.addItem(
        userA.id,
        product.id,
        2,
        "test-idempotentcy-a",
    );
    const cartItemB = await cartService.addItem(
        userB.id,
        product.id,
        2,
        "test-idempotentcy-b",
    );

    if (cartItemA.status !== 201 || typeof cartItemA.orderId !== "number") {
        throw new Error("Failed to create cart item");
    }
    if (cartItemB.status !== 201 || typeof cartItemB.orderId !== "number") {
        throw new Error("Failed to create cart item");
    }

    const orderIdA = cartItemA.orderId;
    const orderIdB = cartItemB.orderId;

    return {
        csrfAgent,
        tokenA: createTestToken({ ...dataUserA, userId: userA.id }),
        tokenB: createTestToken({ ...dataUserB, userId: userB.id }),
        dataAddress,
        userIdValidA: userA.id,
        userIdValidB: userB.id,
        productIdValid: product.id,
        orderIdValidA: orderIdA,
        orderIdValidB: orderIdB,
        cleanup: async () => {
            vi.restoreAllMocks();
            await IdempotencyKey.destroy({
                where: {
                    user_id: { [Op.in]: [userA.id, userB.id] },
                },
            });
            await Order.destroy({ where: { id: orderIdA } });
            await Order.destroy({ where: { id: orderIdB } });
            await Product.destroy({ where: { id: product.id } });
            await User.destroy({ where: { id: userA.id } });
            await User.destroy({ where: { id: userB.id } });

            if (originalJwtSecret === undefined) {
                delete process.env.JWT_SECRET;
            } else {
                process.env.JWT_SECRET = originalJwtSecret;
            }
        },
    };
}
