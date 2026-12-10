import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../app.js";
import request from "supertest";
import User from "../../models/User.js";
import { Op } from 'sequelize'
import { parse } from "zod";
describe("Test validate data resgister", () => {
    afterEach(async() => {
        vi.restoreAllMocks();
        await User.destroy({
            where: {
                [Op.or]: [
                { email: "locletuan121@gmail.com" },
                { username: "tuanloc1" },
                ],
            },
        });
    });
    test("Validate data bad path", async() => {
        const data = {
            username: "tuanloc",
            email: "123",
        } as any

        const record = await request(app)
            .post('/register')
            .send(data)

        expect(record.status).toBe(400)
        expect(record.body.success).toBe(false)
        expect(record.body.error[0].message).toBe("Email không hợp lệ")
        expect(record.body.error[1].message).toBe("Invalid input: expected string, received undefined")
    })

    test("Test happy path", async() => {
        const data = {
            username: "tuanloc1",
            email: "locletuan121@gmail.com",
            password: "123456789"
        } as any

        const record = await request(app)
            .post('/register')
            .send(data)
        
        expect(record.status).toBe(302)
    })
})