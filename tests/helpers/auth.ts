import jwt from "jsonwebtoken";

export function createTestToken() {
    const testSecret = "vitest-favorite-test-secret";
    process.env.JWT_SECRET = testSecret;

    const token = jwt.sign({
        userName: "test-user",
        userId: 7,
        email: "test@example.com",
        role: "customer",
    }, testSecret);

    return token;
}