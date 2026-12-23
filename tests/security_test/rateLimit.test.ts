import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../app.js";
import request from "supertest";
import User from "../../models/User.js";
import { Op } from 'sequelize'
import { createTestToken } from "../helpers/auth.js";
import * as cartService from "../../services/cartService.js";
import jwt from "jsonwebtoken";
import 'dotenv/config'; 
import { randomUUID } from 'node:crypto';
import { createCsrfAgent } from "../helpers/csrf.js";
import { testApiStore } from '../../middleware/rateLimiter.js'


describe("Test rate limit", () => {
    beforeEach(() => {
        app.set('trust proxy', 1);
    });
    afterEach(async () => {
        await testApiStore.resetAll();
    });
    test("Count used and remain request", async() =>{
        const agent = await createCsrfAgent();

        const testRequest1 = await agent.post('/test-rate-limit')
        expect(testRequest1.status).toBe(400)
        expect(testRequest1.body.used).toBe(1)
        expect(testRequest1.body.remaining).toBe(4)

        const testRequest2 = await agent.post('/test-rate-limit')
        expect(testRequest2.status).toBe(400)
        expect(testRequest2.body.used).toBe(2)
        expect(testRequest2.body.remaining).toBe(3)
    })
    test("Block request when limit exceeded", async() =>{
        const agent = await createCsrfAgent();

        for(let i = 0; i < 5; i++){
            const testRequest1 = await agent.post('/test-rate-limit')
            expect(testRequest1.status).toBe(400)
        }

        const testRequest2 = await agent.post('/test-rate-limit')
        expect(testRequest2.status).toBe(429)
    })
    test("Rate limit isolation", async() => {
        const agentA = await createCsrfAgent();
        const agentB = await createCsrfAgent();

        const responseA = await agentA
            .post('/test-rate-limit')
            .set('X-Forwarded-For', '192.168.1.10');

        const responseB = await agentB
            .post('/test-rate-limit')
            .set('X-Forwarded-For', '192.168.1.20');

        expect(responseA.body.used).toBe(1);
        expect(responseB.body.used).toBe(1);
    })
})