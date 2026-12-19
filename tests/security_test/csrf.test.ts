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


describe("Test csrf", () => {
    test("A lack of token", () => {
        //đừng đụng vào đây
    })
})