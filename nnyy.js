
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
        const page = Math.max(1, Number(pg) || 1);
        const url = page > 1
            ? base + "page/" + page + "/"
            : base;

        const res = await this.net.req(url);
        const html = String(res.content || "");

        const data = htmlQuery(html, {
            queries: {
                videos: {
                    selector: ".thumbnail",
                    fields: {
                        title: {
                            selector: "img",
                            attribute: "alt"
                        },
                        pic: {
                            selector: "img",
                            attribute: "data-src"
                        },
                        pic2: {
                            selector: "img",
                            attribute: "data-original"
                        },
                        pic3: {
                            selector: "img",
                            attribute: "src"
                        },
                        link: {
                            selector: "a",
                            attribute: "href"
                        },
                        remarks: {
                            selector: ".note"
                        }
                    }
                }
            }
        });

        const list = (data.videos || []).map(v => {
            let link = String(v.link || "").trim();
            let pic = String(
                v.pic || v.pic2 || v.pic3 || ""
            ).trim();

            if (link.startsWith("/")) {
                link = "https://nnyy.in" + link;
            }

            if (pic.startsWith("/")) {
                pic = "https://nnyy.in" + pic;
            }

            return {
                vod_id: link,
                vod_name: String(v.title || "").trim(),
                vod_pic: pic,
                vod_remarks: String(v.remarks || "").trim()
            };
        }).filter(v =>
            v.vod_name &&
            v.vod_id &&
            !/^\d{4}(大陆|美国|日本|韩国|香港|台湾|丹麦)/.test(v.vod_name)
        );

        return { list };
    }
}
