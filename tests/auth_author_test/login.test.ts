import { afterEach, beforeEach, describe, expect, test, vi, it } from "vitest";
import app from "../../app.js";
import request from "supertest";
import bcrypt from "bcrypt";
import User from "../../models/User.js";
import { Op } from 'sequelize'
import { createTestTokenUser  } from "../helpers/auth.js";
import 'dotenv/config'; 

describe("Test login", () => {
    beforeEach(async () => {
        const dataTest = {
            email: 'test312@gmail.com',
            username: 'testLogin',
            password: await bcrypt.hash('testLogin', 10),
            role:'customer'
        }
        await User.create(dataTest)
    })
    afterEach(async() => {
        vi.restoreAllMocks();
        await User.destroy({
            where: {
                [Op.or]: [
                { email: "test312@gmail.com" },
                { username: "testLogin" },
                ],
            },
        });
    })
    test("Test Happy-path", async() =>{
        const data = {
            email: 'test312@gmail.com',
            password: 'testLogin'
        }
        const addResponse = await request(app)
            .post('/login')
            .send(data)
        expect(addResponse.status).toBe(302);
    })

    test("Test lack of password or email", async() => {
            const addResponse = await request(app)
                .post('/login')
                .send({})
            expect(addResponse.status).toBe(400);
    })

    test("Test wrong password", async() => {
            const data = {
                email: 'test312@gmail.com',
                password: '321'
            }
            const addResponse = await request(app)
                .post('/login')
                .send(data)
            expect(addResponse.status).toBe(401);
        })
    
    test("Should reject when email does not exist", async () => {
        const response = await request(app)
            .post('/login')
            .send({
                email: 'notexist@gmail.com',
                password: 'testLogin'
            })

        expect(response.status).toBe(401)
    })
    test("Should reject when email is missing", async () => {
        const response = await request(app)
            .post('/login')
            .send({ password: '123' })

        expect(response.status).toBe(400)
    })

    test("Should reject when password is missing", async () => {
        const response = await request(app)
            .post('/login')
            .send({ email: 'test312@gmail.com' })

        expect(response.status).toBe(400)
    })
})