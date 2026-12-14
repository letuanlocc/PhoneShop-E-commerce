import jwt from "jsonwebtoken";

export function createTestTokenUser() {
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

export function createTestTokenAdmin() {
    const testSecret = "vitest-favorite-test-secret";
    process.env.JWT_SECRET = testSecret;

    const token = jwt.sign({
        userName: "test-user-admin",
        userId: 8,
        email: "test123@example.com",
        role: "admin",
    }, testSecret);

    return token;
}


export function createTestToken(data: {}){
    const testSecret = "vitest-favorite-test-secret";
    process.env.JWT_SECRET = testSecret;

    const token = jwt.sign(data, testSecret)

    return token
}