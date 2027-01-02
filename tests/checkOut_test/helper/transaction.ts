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

export async function setupCheckoutTransactionFixture() {
    const csrfAgent = await createCsrfAgent();
    const originalJwtSecret = process.env.JWT_SECRET;
    const suffix = randomUUID();
    const dataUser = {
        username: `test-user-transaction-${suffix.slice(0, 8)}`,
        email: `${suffix}@example.com`,
        password: "test-password",
        role: "customer",
    };
    const dataAddress = {
        name: "Tuanloc",
        phone: "0123456789",
        address: "123 Le Hong Phong",
    };

    const user = await User.create(dataUser);
    const product = await Product.create({
        name: "testviCart",
        slug: `test-vi-cart-${randomUUID()}`,
        price: "30000000.00",
        stock: 2,
    });
    const bonusProduct = await Product.create({
        name: "testviCartBonus",
        slug: `test-vi-cart-bonus-${randomUUID()}`,
        price: "30000000.00",
        stock: 1,
    });

    const cartItem = await cartService.addItem(
        user.id,
        product.id,
        2,
        "test-idempotentcy-a",
    );
    const bonusCartItem = await cartService.addItem(
        user.id,
        bonusProduct.id,
        1,
        "test-idempotentcy-b",
    );

    if (cartItem.status !== 201 || typeof cartItem.orderId !== "number") {
        throw new Error("Failed to create cart item");
    }
    if (bonusCartItem.status !== 200 || typeof bonusCartItem.orderId !== "number") {
        throw new Error("Failed to create bonus cart item");
    }

    const orderId = cartItem.orderId;
    const bonusOrderId = bonusCartItem.orderId;

    await bonusProduct.update({ stock: 0 });

    const token = createTestToken({
        ...dataUser,
        userId: user.id,
    });

    return {
        csrfAgent,
        token,
        dataAddress,
        userIdValid: user.id,
        productIdValid: product.id,
        bonusProductIdValid: bonusProduct.id,
        orderIdValid: orderId,
        bonusOrderIdValid: bonusOrderId,
        cleanup: async () => {
            vi.restoreAllMocks();
            await IdempotencyKey.destroy({
                where: {
                    key: { [Op.in]: ["test-key-123", "fake-price-test"] },
                    user_id: user.id,
                },
            });
            await Order.destroy({ where: { id: orderId } });
            await Order.destroy({ where: { id: bonusOrderId } });
            await Product.destroy({ where: { id: product.id } });
            await Product.destroy({ where: { id: bonusProduct.id } });
            await User.destroy({ where: { id: user.id } });

            if (originalJwtSecret === undefined) {
                delete process.env.JWT_SECRET;
            } else {
                process.env.JWT_SECRET = originalJwtSecret;
            }
        },
    };
}
