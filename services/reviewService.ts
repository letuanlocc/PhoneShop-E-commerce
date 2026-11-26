// Đánh giá sản phẩm. Chức năng lưu đánh giá chưa làm (xem controllers/api/reviewApiController.ts);
// hiện chỉ có phần tổng hợp số liệu để trang chi tiết sản phẩm hiển thị.

export type ReviewLike = { rating: number | string };

export type ReviewSummary = {
    count: number;
    roundedAverage: number;     // số sao tô màu (làm tròn)
    averageText: string;        // "4,5" hoặc "–" khi chưa có đánh giá
    bars: { star: number; count: number; percent: number }[];   // 5 sao -> 1 sao
};

export const summarizeReviews = (reviews: ReviewLike[]): ReviewSummary => {
    const count = reviews.length;
    const average = count ? reviews.reduce((sum, review) => sum + Number(review.rating), 0) / count : 0;

    const bars = [5, 4, 3, 2, 1].map(star => {
        const starCount = reviews.filter(review => Number(review.rating) === star).length;
        return { star, count: starCount, percent: count ? Math.round(starCount / count * 100) : 0 };
    });

    return {
        count,
        roundedAverage: Math.round(average),
        averageText: count ? average.toFixed(1).replace('.', ',') : '–',
        bars
    };
};
