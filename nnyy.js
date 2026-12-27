import { Spider } from "catvod";

export default class NNYy extends Spider {
    homeContent() {
        return {
            class: [
                { type_id: "1", type_name: "电影" },
                { type_id: "2", type_name: "电视剧" },
                { type_id: "3", type_name: "动漫" },
                { type_id: "4", type_name: "综艺" }
            ]
        };
    }

    async categoryContent(tid, pg) {
        const res = await this.net.req("https://nnyy.in/dianying/");
        const html = String(res.content || "");
        const list = [];
        const reg = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
        let m;

        while ((m = reg.exec(html)) !== null) {
            const attrs = m[1];
            const body = m[2];

            const hrefMatch = attrs.match(/href=["']([^"']+\.html(?:\?[^"']*)?)["']/i);
            if (!hrefMatch) continue;

            let name = body
                .replace(/<[^>]*>/g, "")
                .replace(/&nbsp;/g, " ")
                .replace(/&amp;/g, "&")
                .trim();

            if (!name) {
                const titleMatch = attrs.match(/title=["']([^"']+)["']/i);
                if (titleMatch) name = titleMatch[1];
            }

            if (!name || list.some(v => v.vod_id === hrefMatch[1])) continue;

            list.push({
                vod_id: hrefMatch[1],
                vod_name: name,
                vod_remarks: ""
            });
        }

        return { list: list };
    }
}