import { ipKeyGenerator, rateLimit, type Options, MemoryStore } from 'express-rate-limit';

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

export const loginlIpLimiter = createLimiter(15, 5 , {
    skipSuccessfulRequests: true,
    keyGenerator: (req) => ipKeyGenerator(req.ip ?? req.socket.remoteAddress ?? 'unknown'),
})

export const loginEmailIpLimiter = createLimiter(15, 5 , {
    skipSuccessfulRequests: true,   
    keyGenerator: (req) => `${req.body?.email}:${ipKeyGenerator(req.ip ?? req.socket.remoteAddress ?? 'unknown')}`,
})

export const loginEmailLimiter = createLimiter(15, 20, {
    skipSuccessfulRequests: true,
    keyGenerator: (req) => `${req.body?.email}`
});

export const registerLimiter = createLimiter(15, 5)

export const postApiLimiter = createLimiter(15, 30)

export const testApiStore = new MemoryStore();

export const testApiLimiter = createLimiter(15, 5, {store: testApiStore})



