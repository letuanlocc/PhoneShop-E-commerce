import fs from 'node:fs';
import path from 'node:path';
import axios from 'axios';
import { errorMessage } from '../utils/errors.js';
import { findByClass, findByTag, getAttr, getText, parseHtml } from '../utils/scraperDom.js';

async function scraper() {
    try {
        const filePath = path.join(import.meta.dirname, '../data/categoryALL.json');
        const rawData = fs.readFileSync(filePath, 'utf8');
        const categories: { name?: string; name_category?: string }[] = JSON.parse(rawData);
        console.log("Số category:", categories.length);
        const allProducts: Record<string, string | undefined>[] = [];

        for (const item of categories) {

            const nameUrl = item.name || item.name_category;
            const name_category = nameUrl;
            if (!nameUrl) continue;

            const URL = `https://cellphones.com.vn/mobile/${nameUrl}.html`;

            try {
                const response = await axios.get<string>(URL);
                const document = parseHtml(response.data);

                for (const element of findByClass(document, "product-info")) {
                    const link = findByTag(element, "a")[0];
                    if (!link) continue;

                    const nameNode = findByClass(element, "product__name")[0];
                    const priceNode = findByClass(element, "product__price--show")[0];
                    const image = findByTag(element, "img")[0];

                    allProducts.push({
                        name: nameNode ? getText(nameNode) : "",
                        price: priceNode ? getText(priceNode) : "",
                        image_url: image ? getAttr(image, "src") : undefined,
                        href: getAttr(link, "href"),
                        name_category
                    });
                }

            } catch (pageError) {
                console.warn(`Bỏ qua trang ${URL} do lỗi:`, errorMessage(pageError));
            }
        }

        fs.writeFileSync(
            path.join(import.meta.dirname, '../data/data_href.json'),
            JSON.stringify(allProducts, null, 2)
        );

        console.log(`Hoàn tất! Đã lưu tổng cộng ${allProducts.length} sản phẩm vào file data_href.json`);

    } catch (error) {
        console.error("Scraping error:", errorMessage(error));
    }
}

scraper();
