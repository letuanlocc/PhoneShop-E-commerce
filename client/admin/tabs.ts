// Trang admin: chuyển tab (Sản phẩm / Đơn hàng). Tab đang mở được ghi vào #hash của URL.

const adminTabs = document.querySelectorAll<HTMLElement>('[data-admin-tab]');
const adminPanels = document.querySelectorAll<HTMLElement>('[data-admin-panel]');

function openAdminTab(name: string | undefined): void {
    const tab = [...adminTabs].some((item) => item.dataset.adminTab === name) ? name : 'products';
    adminTabs.forEach((item) => item.classList.toggle('active', item.dataset.adminTab === tab));
    adminPanels.forEach((panel) => {
        panel.hidden = panel.dataset.adminPanel !== tab;
    });
}

adminTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
        history.replaceState(null, '', '#' + tab.dataset.adminTab);
        openAdminTab(tab.dataset.adminTab);
    });
});

// Giữ đúng tab sau khi tải lại trang (ví dụ sau khi hủy đơn)
openAdminTab(window.location.hash.replace('#', ''));
