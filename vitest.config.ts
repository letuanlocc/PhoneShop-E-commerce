import { defineConfig } from "vitest/config";

process.env.NODE_ENV = "test";
process.env.TEST_DB_NAME ??= "phone_shop_vitest_test";

export default defineConfig({
    test: {
        environment: "node",
    },
});
