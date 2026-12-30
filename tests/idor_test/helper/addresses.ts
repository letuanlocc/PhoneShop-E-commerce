import { Address } from "../../../models/index.js";
import { createIdorUsers } from "./users.js";

export async function setupAddressFixture() {
    const { userB, tokenA, cleanupUsers } = await createIdorUsers("idorAddr");

    const addressB = await Address.create({
        user_id: userB.id,
        name: "User B",
        phone: "0900000000",
        street: "123 Test Street",
        is_default: false,
    });

    return {
        tokenA,
        addressBId: addressB.id,
        cleanup: async () => {
            await Address.destroy({ where: { id: addressB.id } });
            await cleanupUsers();
        },
    };
}
