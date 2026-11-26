// Lấy message của một lỗi bất kỳ (catch trong TS có kiểu unknown).
export const errorMessage = (error: unknown): string =>
    error instanceof Error ? error.message : String(error);
