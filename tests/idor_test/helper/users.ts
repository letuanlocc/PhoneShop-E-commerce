import { randomUUID } from "node:crypto";
import { User } from "../../../models/index.js";
import { createTestToken } from "../../helpers/auth.js";

function restoreJwtSecret(original: string | undefined): void {
    if (original === undefined) {
        delete process.env.JWT_SECRET;
    } else {
        process.env.JWT_SECRET = original;
    }
}

export async function createIdorUsers(prefix: string) {
    const originalJwtSecret = process.env.JWT_SECRET;
    const suffix = randomUUID().replaceAll("-", "");

    const userA = await User.create({
        username: `${prefix}A_${suffix.slice(0, 12)}`,
        email: `${prefix.toLowerCase()}-a-${suffix}@example.com`,
        password: "test-password",
        role: "customer",
    });
    const userB = await User.create({
        username: `${prefix}B_${suffix.slice(0, 12)}`,
        email: `${prefix.toLowerCase()}-b-${suffix}@example.com`,
        password: "test-password",
        role: "customer",
    });

    const tokenA = createTestToken({
        userId: userA.id,
        userName: userA.username,
        email: userA.email,
        role: "customer",
    });

    const cleanupUsers = async () => {
        await User.destroy({ where: { id: userA.id } });
        await User.destroy({ where: { id: userB.id } });
        restoreJwtSecret(originalJwtSecret);
    };

    return { userA, userB, tokenA, suffix, cleanupUsers };
}
