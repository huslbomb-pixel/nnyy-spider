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
        const paths = {
            "1": "dianying",
            "2": "dianshiju",
            "3": "dongman",
            "4": "zongyi"
        };

        const path = paths[String(tid)] || "dianying";
        const page = Math.max(1, Number(pg) || 1);
        const url = "https://nnyy.in/" + path +
            (page > 1 ? "/page/" + page + "/" : "/");

        const res = await this.net.req(url);
        const html = String(res.content || "");
        const list = [];

        const re = /<a\b([^>]*?)href=["']([^"']+)["']([^>]*)>([\s\S]*?)<img\b([^>]*)>/gi;
        let m;

        while ((m = re.exec(html)) !== null) {
            const href = m[2];
            const tag = m[5];

            const alt = (tag.match(/\balt=["']([^"']*)["']/i) || [])[1] || "";
            const pic = (tag.match(/\b(?:data-src|data-original|src)=["']([^"']+)["']/i) || [])[1] || "";

            if (!alt || !pic) continue;
            if (/努努影院|logo/i.test(alt)) continue;

            const link = /^https?:\/\//i.test(href)
                ? href
                : "https://nnyy.in" + (href.startsWith("/") ? "" : "/") + href;

            const image = /^https?:\/\//i.test(pic)
                ? pic
                : "https://nnyy.in" + (pic.startsWith("/") ? "" : "/") + pic;

            if (list.some(v => v.vod_id === link)) continue;

            list.push({
                vod_id: link,
                vod_name: alt,
                vod_pic: image,
                vod_remarks: ""
            });
        }

        return { list };
    }
}