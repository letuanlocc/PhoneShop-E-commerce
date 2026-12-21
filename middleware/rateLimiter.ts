import { rateLimit } from 'express-rate-limit';

export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    handler: (req, res, next, options) => {
        const resetTime = (req as any).rateLimit?.resetTime as Date | undefined;
        const seconds = resetTime
            ? Math.max(1, Math.ceil((resetTime.getTime() - Date.now()) / 1000))
            : Math.ceil(options.windowMs / 1000);
        const wait = seconds >= 60 ? `${Math.ceil(seconds / 60)} phút` : `${seconds} giây`;

        res.status(options.statusCode).json({
            message: `Bạn thao tác quá nhanh, vui lòng thử lại sau ${wait}.`,
        });
    },
});
