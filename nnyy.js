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

        return {
            list: [{
                vod_id: "debug",
                vod_name: "网页长度：" + html.length,
                vod_remarks:
                    "thumbnail数量：" + (html.match(/thumbnail/g) || []).length +
                    "；img数量：" + (html.match(/<img/gi) || []).length
            }]
        };
    }
}