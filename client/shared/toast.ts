// Thông báo nhỏ góc màn hình, tự ẩn sau 3 giây.

type ToastType = 'success' | 'error' | 'waitting';

export function showToast(message: string, type: ToastType = 'success'): void {
    let container = document.querySelector<HTMLDivElement>('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'toast-error' : ''}`;
    const icon = type === 'error' ? '✕' : '✓';
    toast.innerHTML = `<span class="toast-icon">${icon}</span><span>${message}</span>`;
    container.appendChild(toast);
    toast.className = `toast ${type === 'error' ? 'toast-error' : ''}`;

    requestAnimationFrame(() => {
        toast.classList.add('show');
    });

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3000);
}
