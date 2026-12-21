import { z } from "zod";
import type { Request, Response, NextFunction } from 'express';

export const validateData = (schema: z.ZodType) =>{
    return(req: Request, res: Response, next: NextFunction ) => {
        const result = schema.safeParse(req.body)

        if(!result.success){
            return res.status(400).json({
                success: false,
                error: result.error.issues
            })
        }
        
        req.body = result.data

        next()
    }
}

export const validateFormData = (schema: z.ZodType, viewName: string) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const result = schema.safeParse(req.body)

        if (!result.success) {
            if (!req.is("application/x-www-form-urlencoded") && !req.is("multipart/form-data")) {
                return res.status(400).json({
                    success: false,
                    error: result.error.issues
                });
            }

            const error = result.error.issues
                .find(issue => issue.message)
                ?.message || "Dữ liệu không hợp lệ";

            return res.status(400).render(viewName, {
                error,
                username: typeof req.body.username === "string" ? req.body.username : "",
                email: typeof req.body.email === "string" ? req.body.email : ""
            });
        }

        req.body = result.data
        next()
    }
}

