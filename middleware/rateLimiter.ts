import { ipKeyGenerator, rateLimit, type Options, MemoryStore } from 'express-rate-limit';

import {getLimit} from '../utils/rateLimiter.js'

export function createLimiter(minutes: number, limit: number, extra: Partial<Options> = {}){
    return rateLimit({
        windowMs: minutes * 60 * 1000,
        limit,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
        message: { message: 'Bạn thao tác quá nhiều, vui lòng thử lại sau.' }, 
        ...extra,
    })
}

export const loginlIpLimiter = createLimiter(15, getLimit(5, 1000) , {
    skipSuccessfulRequests: true,
    keyGenerator: (req) => ipKeyGenerator(req.ip ?? req.socket.remoteAddress ?? 'unknown'),
})

export const loginEmailIpLimiter = createLimiter(15, getLimit(5, 1000), {
    skipSuccessfulRequests: true,   
    keyGenerator: (req) => `${req.body?.email}:${ipKeyGenerator(req.ip ?? req.socket.remoteAddress ?? 'unknown')}`,
})

export const loginEmailLimiter = createLimiter(15, getLimit(20, 1000), {
    skipSuccessfulRequests: true,
    keyGenerator: (req) => `${req.body?.email}`
});

export const registerLimiter = createLimiter(15, getLimit(30, 1000))

export const postApiLimiter = createLimiter(15, getLimit(30, 1000))

export const testApiStore = new MemoryStore();

export const testApiLimiter = createLimiter(15, 5, {store: testApiStore})



