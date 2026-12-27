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
        const imgs = [...html.matchAll(/<img\b[^>]*>/gi)];
        const list = [];

        for (const m of imgs) {
            const tag = m[0];

            const getAttr = (name) => {
                const re = new RegExp(
                    "\\b" + name + "\\s*=\\s*[\"']([^\"']*)[\"']",
                    "i"
                );
                return (tag.match(re) || [])[1] || "";
            };

            const name = getAttr("alt").trim();
            const pic = (
                getAttr("data-src") ||
                getAttr("data-original") ||
                getAttr("src")
            ).trim();

            if (!name || !pic || /努努影院|logo/i.test(name)) continue;

            const idMatch = pic.match(/\/nnimg2\/(\d+)\.(?:jpg|jpeg|png|webp)/i);
            if (!idMatch) continue;

            const id = idMatch[1];
            const detailUrl = "https://nnyy.in/" + path + "/" + id + ".html";
            const picUrl = /^https?:\/\//i.test(pic)
                ? pic
                : "https://nnyy.in" + (pic.startsWith("/") ? "" : "/") + pic;

            if (list.some(v => v.vod_id === detailUrl)) continue;

            list.push({
                vod_id: detailUrl,
                vod_name: name,
                vod_pic: picUrl,
                vod_remarks: ""
            });
        }

        return { list };
    }

    async detailContent(ids) {
        const list = [];

        for (const id of ids) {
            const url = String(id);
            const res = await this.net.req(url);
            const html = String(res.content || "");

            const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
            const descMatch = html.match(
                /<meta[^>]+(?:name|property)=["'](?:description|og:description)["'][^>]+content=["']([^"']*)["']/i
            );

            let name = titleMatch
                ? titleMatch[1].replace(/<[^>]+>/g, "").trim()
                : "努努影院影片";

            name = name
                .replace(/\s*[-_|]\s*努努影院.*/i, "")
                .replace(/&amp;/g, "&");

            const description = descMatch
                ? descMatch[1].trim()
                : "";

            const num = url.match(/(\d+)\.html/i);
            const pic = num
                ? "https://nnyy.in/nnimg2/" + num[1] + ".jpg"
                : "";

            list.push({
                vod_id: url,
                vod_name: name,
                vod_pic: pic,
                vod_content: description,
                vod_play_from: "",
                vod_play_url: ""
            });
        }

        return { list };
    }
}