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

        const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].slice(0, 5);

        return {
            list: imgs.map((m, i) => {
                const tag = m[0];
                const alt = (tag.match(/\balt=["']([^"']*)/i) || [])[1] || "";
                const src = (tag.match(/\b(?:data-src|data-original|src)=["']([^"']*)/i) || [])[1] || "";

                return {
                    vod_id: src || String(i),
                    vod_name: alt || "图片" + (i + 1),
                    vod_pic: src,
                    vod_remarks: tag.slice(0, 180)
                };
            })
        };
    }
}