import { Spider } from "catvod";

const BASE = "https://nnyy.in/";

const PATHS = {
    "1": "dianying",
    "2": "dianshiju",
    "3": "dongman",
    "4": "zongyi"
};

export default class NNYy extends Spider {

    homeContent(filter) {
        return {
            class: [
                { type_id: "1", type_name: "电影" },
                { type_id: "2", type_name: "电视剧" },
                { type_id: "3", type_name: "动漫" },
                { type_id: "4", type_name: "综艺" }
            ]
        };
    }

    async categoryContent(tid, pg, filter, extend) {
        const path = PATHS[String(tid)];
        if (!path) return { list: [] };

        const page = Math.max(1, Number(pg) || 1);
        const url = BASE + path + (page > 1 ? "/page/" + page + "/" : "/");

        const res = await this.net.req(url);
        const html = typeof res.content === "string"
            ? res.content
            : "";

        const list = [];
        const seen = {};

        const re = /<a\b([^>]*href=["']([^"']+\.html(?:\?[^"']*)?)["'][^>]*)>([\s\S]*?)<\/a>/gi;
        let m;

        while ((m = re.exec(html)) !== null) {
            let href = m[2];
            let body = m[3];

            href = href.replace(/&amp;/g, "&");
            if (href.startsWith("//")) href = "https:" + href;
            else if (href.startsWith("/")) href = "https://nnyy.in" + href;
            else if (!/^https?:\/\//i.test(href)) href = BASE + href;

            if (seen[href]) continue;

            const titleMatch =
                m[1].match(/title=["']([^"']+)["']/i) ||
                body.match(/alt=["']([^"']+)["']/i);

            let name = titleMatch ? titleMatch[1] : "";
            if (!name) {
                name = body
                    .replace(/<[^>]+>/g, " ")
                    .replace(/&nbsp;|&#160;/g, " ")
                    .replace(/&amp;/g, "&")
                    .replace(/\s+/g, " ")
                    .trim();
            }

            if (!name || name.length > 100) continue;

            const picMatch = body.match(
                /(?:data-src|data-original|src)=["']([^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/i
            );

            let pic = picMatch ? picMatch[1] : "";
            if (pic.startsWith("//")) pic = "https:" + pic;
            else if (pic.startsWith("/")) pic = "https://nnyy.in" + pic;

            seen[href] = true;

            list.push({
                vod_id: href,
                vod_name: name,
                vod_pic: pic,
                vod_remarks: ""
            });
        }

        return {
            page: page,
            pagecount: 999,
            limit: list.length,
            total: 999999,
            list: list
        };
    }
}