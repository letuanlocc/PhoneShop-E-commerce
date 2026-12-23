import fs from 'node:fs';
import axios from 'axios';
import { errorMessage } from '../utils/errors.js';
import { findByClass, findByTag, getAttr, parseHtml } from '../utils/scraperDom.js';

const URL = "https://cellphones.com.vn/mobile.html";

async function scraper() {
    try {
        const response = await axios.get<string>(URL);

        const html = response.data;

        const document = parseHtml(html);

        const category: { name: string }[] = [];

        for (const brand of findByClass(document, "list-brand")) {
            for (const element of findByTag(brand, "a")) {
                const image = findByTag(element, "img")[0];
                const name_category = image ? getAttr(image, "alt") ?? "" : "";

                const textLower = name_category.toLowerCase();
                const name = textLower
                    .replace("điện thoại", "")
                    .replace("máy tính bảng", "")
                    .trim();
                category.push({
                    name
                });

                console.log(category);

                fs.writeFileSync(
                    'categoryALL.json',
                    JSON.stringify(category, null, 2)
                );
            }
        }

        console.log("Đã lưu vào categoryALL.json");
    } catch (error) {
        console.error("Scraping error:", errorMessage(error));
    }
}

scraper();
