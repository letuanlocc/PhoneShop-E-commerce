// Lấy message của một lỗi bất kỳ (catch trong TS có kiểu unknown).
export const errorMessage = (error: unknown): string =>
    error instanceof Error ? error.message : String(error);

export class CheckoutError extends Error {
    constructor(
        public status: number,
        message: string
    ) {
        super(message);
        this.name = "CheckoutError";
    }
}