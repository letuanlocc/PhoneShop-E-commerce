import crypto from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import { Op, UniqueConstraintError } from "sequelize";
import IdempotencyKey from "../models/IdempotencyKey.js";

const STALE_MS = 15 * 60_000;
const EXPIRE_MS = 24 * 60 * 60_000; 

export async function idempotency(req: Request, res: Response, next: NextFunction) {
    const key = req.header("Idempotency-Key"); 

    if (!key) {
        return res.status(400).json({ message: "Thiếu header Idempotency-Key" });
    }

    const userId = req.user?.userId;

    if (!userId) {
        return res.status(401).json({ message: "Chưa đăng nhập" });
    }

    const fingerprint = `${req.method}:${req.baseUrl}${req.path}:${JSON.stringify(req.body)}`;
    const requestHash = crypto.createHash("sha256").update(fingerprint).digest("hex");

    try {
        // Chèn trước: nhờ unique index, chỉ MỘT request thắng khi có nhiều request đồng thời
        await IdempotencyKey.create({
            key, user_id: userId, request_hash: requestHash, status: "processing",
        });
    } catch (err) {
        if (!(err instanceof UniqueConstraintError)) return next(err);

        const existing = await IdempotencyKey.findOne({ where: { key, user_id: userId } });
        if (!existing) return res.status(409).json({ message: "Vui lòng thử lại" });

        if (existing.request_hash !== requestHash) {
            return res.status(422).json({ message: "Key này đã dùng cho request khác" });
        }
        if (existing.status === "processing") {
            return res.status(409).json({ message: "Request đang được xử lý" });
        }
        // Đã xong: trả lại đúng kết quả cũ
        return res.status(existing.response_status!).json(existing.response_body);
    }

    // Request kết thúc mà service không đánh dấu done (404, 400, exception...)
    // thì xóa key để client sửa rồi thử lại được
    let cleaned = false;

    const cleanup = async() => {
        if (cleaned) return;
        cleaned = true;
        await IdempotencyKey.destroy({
            where: { key, user_id: userId, status: "processing" },
        }).catch(console.error);
    };

    res.on("finish", cleanup);
    
    next();
}



export function startIdempotencyCleanup() {
    setInterval(async () => {
        try {
            const now = Date.now();
            await IdempotencyKey.destroy({
                where: {
                    [Op.or]: [
                        { status: "processing", createdAt: { [Op.lt]: new Date(now - STALE_MS) } },
                        { createdAt: { [Op.lt]: new Date(now - EXPIRE_MS) } },
                    ],
                },
            });
        } catch (err) {
            console.error("Idempotency cleanup lỗi:", err);
        }
    }, 60_000);
}