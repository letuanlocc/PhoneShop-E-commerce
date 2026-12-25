import { defineConfig } from "vitest/config";

process.env.NODE_ENV = "test";
process.env.TEST_DB_NAME ??= "phone_shop_vitest_test";

export default defineConfig({
    test: {
        environment: "node",
        coverage: {
            enabled: true,
            provider: "v8",
            reporter: ["text", "html", "json", "lcov"],
            reportsDirectory: "./coverage",
            include: [
                "app.ts",
                "server.ts",
                "config/**/*.ts",
                "constants/**/*.ts",
                "controllers/**/*.ts",
                "middleware/**/*.ts",
                "models/**/*.ts",
                "routes/**/*.ts",
                "schemas/**/*.ts",
                "services/**/*.ts",
                "simple_scraper/**/*.ts",
                "utils/**/*.ts",
            ],
            exclude: [
                "tests/**",
                "node_modules/**",
                "client/**",
            ],
        },
    },
});
