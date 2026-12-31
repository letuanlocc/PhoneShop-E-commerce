import { randomUUID } from "node:crypto";
import { vi } from "vitest";
import 'dotenv/config';
import User from "../../../models/User.js";
import Product from "../../../models/Product.js";
import Order from "../../../models/Order.js";
import * as cartService from "../../../services/cartService.js";
import { createTestToken } from "../../helpers/auth.js";
import { createCsrfAgent } from "../../helpers/csrf.js";

export async function setupUpdateDeleteCartFixture() {
    const csrfAgent = await createCsrfAgent();
    const originalJwtSecret = process.env.JWT_SECRET;
    const suffix = randomUUID();

    const dataUser = {
        username: `test-user-update-cart-${suffix.slice(0, 8)}`,
        email: `${suffix}@example.com`,
        password: "test-password",
        role: "customer",
    };

    const user = await User.create(dataUser);
    const product = await Product.create({
        name: "testviCart",
        slug: `test-vi-cart-${randomUUID()}`,
        price: "30000000.00",
        stock: 2,
    });

    const addCartItem = await cartService.addItem(
        user.id,
        product.id,
        1,
        "test-idempotentcy"
    );

    if (addCartItem.status !== 201 || typeof addCartItem.orderId !== "number") {
        throw new Error("Failed to create cart item");
    }

    const orderIdValid = addCartItem.orderId;
    const token = createTestToken({
        ...dataUser,
        userId: user.id,
    });

    return {
        csrfAgent,
        token,
        userIdValid: user.id,
        productIdValid: product.id,
        orderIdValid,
        cleanup: async () => {
            vi.restoreAllMocks();
            await Order.destroy({ where: { id: orderIdValid } });
            await Product.destroy({ where: { id: product.id } });
            await User.destroy({ where: { id: user.id } });
            if (originalJwtSecret === undefined) {
                delete process.env.JWT_SECRET;
            } else {
                process.env.JWT_SECRET = originalJwtSecret;
            }
        },
    };
}
