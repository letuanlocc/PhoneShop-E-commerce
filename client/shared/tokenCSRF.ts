
export const getTokenCSRF = async() =>{
    const response = await fetch('/csrf-token', {
        credentials: 'same-origin'
    });

    if (!response.ok) {
        throw new Error(`Không lấy được CSRF token (HTTP ${response.status})`);
    }

    const data: { token?: string } = await response.json();

    if (!data?.token) {
        throw new Error('Response không có trường token');
    }

    return data.token;
}
