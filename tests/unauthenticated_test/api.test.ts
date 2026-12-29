import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { randomUUID } from "node:crypto";
import { Category, Product } from "../../models/index.js";
import { createCsrfAgent } from "../helpers/csrf.js";

type HttpMethod = "get" | "post" | "patch" | "delete";

type RouteCase = {
    method: HttpMethod;
    path: (ids: { productId: number; categoryId: number }) => string;
    label: string;
};

const protectedApiRoutes: RouteCase[] = [
    // /api/cart
    { method: "post", label: "/api/cart/items", path: () => "/api/cart/items" },
    { method: "patch", label: "/api/cart/items/:productId", path: ({ productId }) => `/api/cart/items/${productId}` },
    { method: "delete", label: "/api/cart/items/:productId", path: ({ productId }) => `/api/cart/items/${productId}` },

    // /api/orders
    { method: "get", label: "/api/orders", path: () => "/api/orders" },
    { method: "post", label: "/api/orders", path: () => "/api/orders" },
    { method: "patch", label: "/api/orders/:id", path: () => "/api/orders/1" },

    // /api/me
    { method: "patch", label: "/api/me", path: () => "/api/me" },
    { method: "post", label: "/api/me/addresses", path: () => "/api/me/addresses" },
    { method: "patch", label: "/api/me/addresses/:id", path: () => "/api/me/addresses/1" },
    { method: "delete", label: "/api/me/addresses/:id", path: () => "/api/me/addresses/1" },
    { method: "get", label: "/api/me/favorite", path: () => "/api/me/favorite" },
    { method: "post", label: "/api/me/favorite", path: () => "/api/me/favorite" },
    { method: "delete", label: "/api/me/favorite/:productId", path: ({ productId }) => `/api/me/favorite/${productId}` },

    // reviews
    { method: "post", label: "/api/products/:productId/reviews", path: ({ productId }) => `/api/products/${productId}/reviews` },
    { method: "delete", label: "/api/reviews/:id", path: () => "/api/reviews/1" },

    // /api/admin
    { method: "get", label: "/api/admin/products", path: () => "/api/admin/products" },
    { method: "post", label: "/api/admin/products", path: () => "/api/admin/products" },
    { method: "get", label: "/api/admin/products/:id", path: ({ productId }) => `/api/admin/products/${productId}` },
    { method: "patch", label: "/api/admin/products/:id", path: ({ productId }) => `/api/admin/products/${productId}` },
    { method: "delete", label: "/api/admin/products/:id", path: ({ productId }) => `/api/admin/products/${productId}` },
    { method: "get", label: "/api/admin/categories", path: () => "/api/admin/categories" },
    { method: "post", label: "/api/admin/categories", path: () => "/api/admin/categories" },
    { method: "get", label: "/api/admin/categories/:id", path: ({ categoryId }) => `/api/admin/categories/${categoryId}` },
    { method: "delete", label: "/api/admin/categories/:id", path: ({ categoryId }) => `/api/admin/categories/${categoryId}` },
    { method: "get", label: "/api/admin/orders", path: () => "/api/admin/orders" },
    { method: "patch", label: "/api/admin/orders/:id", path: () => "/api/admin/orders/1" },
    { method: "get", label: "/api/admin/products/:id/price-changes", path: ({ productId }) => `/api/admin/products/${productId}/price-changes` },
    { method: "post", label: "/api/admin/products/:id/price-changes", path: ({ productId }) => `/api/admin/products/${productId}/price-changes` },
    { method: "post", label: "/api/admin/bulk-price-changes/preview", path: () => "/api/admin/bulk-price-changes/preview" },
    { method: "post", label: "/api/admin/bulk-price-changes", path: () => "/api/admin/bulk-price-changes" },
    { method: "get", label: "/api/admin/price-comparisons", path: () => "/api/admin/price-comparisons" },
    { method: "get", label: "/api/admin/products/:id/competitor-prices", path: ({ productId }) => `/api/admin/products/${productId}/competitor-prices` },
    { method: "post", label: "/api/admin/products/:id/competitor-prices", path: ({ productId }) => `/api/admin/products/${productId}/competitor-prices` },
    { method: "post", label: "/api/admin/competitor-prices/import", path: () => "/api/admin/competitor-prices/import" },
    { method: "delete", label: "/api/admin/competitor-prices/:id", path: () => "/api/admin/competitor-prices/1" },
];

describe("API unauthenticated access", () => {
    let csrfAgent: Awaited<ReturnType<typeof createCsrfAgent>>;
    let categoryId: number | undefined;
    let productId: number | undefined;

    beforeAll(async () => {
        csrfAgent = await createCsrfAgent();
    });

    beforeEach(async () => {
        const fixtureId = randomUUID().replaceAll("-", "");
        const category = await Category.create({
            name: `Unauth${fixtureId.slice(0, 12)}`,
        });
        categoryId = category.id;

        const product = await Product.create({
            name: `UnauthProduct${fixtureId}`,
            slug: `unauth-product-${fixtureId}`,
            price: "1000000.00",
            stock: 5,
            category_id: category.id,
        });
        productId = product.id;
    });

    afterEach(async () => {
        if (productId !== undefined) {
            await Product.destroy({ where: { id: productId } });
            productId = undefined;
        }
        if (categoryId !== undefined) {
            await Category.destroy({ where: { id: categoryId } });
            categoryId = undefined;
        }
    });

    test.each(protectedApiRoutes)(
        "$method $label without token redirects to /login",
        async ({ method, path }) => {
            const url = path({
                productId: productId!,
                categoryId: categoryId!,
            });
            const response = await csrfAgent[method](url);

            expect(response.status).toBe(302);
            expect(response.headers.location).toBe("/login");
        }
    );
});
