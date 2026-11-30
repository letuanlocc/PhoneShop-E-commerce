// Nút trái tim trên thẻ sản phẩm: chỉ đổi trạng thái hiển thị (chức năng yêu thích chưa lưu lên server).
document.querySelectorAll<HTMLButtonElement>('.favorite').forEach((button) => {
    button.addEventListener("click", () => {
        const pressed = button.getAttribute('aria-pressed') === 'true';
        button.setAttribute('aria-pressed', String(!pressed));
    });
});





