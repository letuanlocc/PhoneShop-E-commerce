import fs from 'node:fs';
import path from 'node:path';
import axios from 'axios';
import { errorMessage } from '../utils/errors.js';
import { findByClass, findByTag, getText, parseHtml } from '../utils/scraperDom.js';

type ProductDescription = {
    name: string;
    description: Record<string, string>;
};

async function scraper() {
    try {
        const filePath = path.join(import.meta.dirname, '../data/data_href.json');
        const getHref = fs.readFileSync(filePath, 'utf8');
        const hrefs: { href: string; name: string }[] = JSON.parse(getHref);
        console.log("Số sản phẩm:", hrefs.length);
        const allProducts: ProductDescription[] = [];
        for (const item of hrefs) {
            //loop 1
            const href = item.href;
            const name = item.name;
            const url = href.replace("href: ", "").trim();
            try {
                const response = await axios.get<string>(url);

                const document = parseHtml(response.data);

                const product: ProductDescription = {
                    name: name,
                    description: {}
                };
                ///loop 2
                for (const technicalContent of findByClass(document, "technical-content")) {
                    for (const row of findByTag(technicalContent, "tr")) {
                        const cells = findByTag(row, "td");
                        if (cells.length < 2) continue;

                        const firstCell = cells[0];
                        const secondCell = cells[1];
                        if (!firstCell || !secondCell) continue;

                        const attribute = getText(firstCell);
                        const paragraphs = findByTag(secondCell, "p");
                        const value = paragraphs.length > 0
                            ? getText(paragraphs)
                            : getText(secondCell);

                        if (attribute && value) {
                            product.description[attribute] = value;
                        }
                    }
                }

                allProducts.push(product);

                fs.writeFileSync(
                    path.join(import.meta.dirname, '../data/data_description.json'),
                    JSON.stringify(allProducts, null, 2)
                );

                console.log("Đã lưu vào data_description.json");
            } catch (error) {
                console.error(`Lỗi khi truy cập URL ${url}:`, errorMessage(error));
            }

        }
    } catch (error) {
        console.error("Scraping error:", errorMessage(error));
    }
}

scraper();
