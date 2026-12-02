import type { ApiMessage } from '../types.ts';

export async function sendJson(url: string, method: string, body?: unknown): Promise<{ ok: boolean; data: ApiMessage } | null> {
    const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? null : JSON.stringify(body)
    });

    if (response.redirected) {
        window.location.href = response.url;
        return null;
    }

    let data: ApiMessage = {};
    
    try {
        data = await response.json();
    } catch (err) {
        data = {};
    }
    return { ok: response.ok, data };
}