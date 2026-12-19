import type { ApiMessage } from '../types.ts';
import { getTokenCSRF } from '../shared/tokenCSRF.js'

export async function sendJson(url: string, method: string, body?: unknown, key?: string): Promise<{ ok: boolean; data: ApiMessage } | null> {
    const token = await getTokenCSRF()
    const headers: Record<string, string> = { "Content-Type": "application/json","x-csrf-token": token };
    if (key) headers["Idempotency-Key"] = key;
    const response = await fetch(url, {
        method,
        headers,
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