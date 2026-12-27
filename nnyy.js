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
        try {
            const res = await this.net.req("https://nnyy.in/dianying/");
            return {
                list: [{
                    vod_id: "test",
                    vod_name: "HTTP状态：" + res.code,
                    vod_remarks: "正文长度：" + String(res.content || "").length
                }]
            };
        } catch (e) {
            return {
                list: [{
                    vod_id: "error",
                    vod_name: "请求失败",
                    vod_remarks: String(e)
                }]
            };
        }
    }
}