import { Spider, htmlQuery } from "catvod";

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
        const urls = {
            "1": "https://nnyy.in/dianying/",
            "2": "https://nnyy.in/dianshiju/",
            "3": "https://nnyy.in/dongman/",
            "4": "https://nnyy.in/zongyi/"
        };

        const base = urls[String(tid)] || urls["1"];
        const url = pg > 1 ? base + "page/" + pg + "/" : base;
        const res = await this.net.req(url);
        const html = String(res.content || "");

        const data = htmlQuery(html, {
            queries: {
                videos: {
                    selector: ".lists-content li",
                    fields: {
                        title: { selector: "a" },
                        link: { selector: "a", attribute: "href" },
                        pic: { selector: "img", attribute: "data-src" },
                        pic2: { selector: "img", attribute: "src" },
                        pic3: { selector: "img", attribute: "data-original" }
                    }
                }
            }
        });

        const videos = (data.videos || []).map(v => {
            const link = String(v.link || "");
            return {
                vod_id: link.startsWith("http")
                    ? link
                    : "https://nnyy.in" + link,
                vod_name: String(v.title || "").trim(),
                vod_pic: v.pic || v.pic3 || v.pic2 || "",
                vod_remarks: ""
            };
        }).filter(v => v.vod_name && v.vod_id);

        return { list: videos };
    }
}