import { Spider, page } from "catvod";

const HOST = "https://nnyy.in";
const PAGE_SIZE = 20;

function clean(s) {
    return String(s || "")
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/<style[\s\S]*?<\/style>/gi, "")
        .replace(/<[^>]+>/g, "")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, " ")
        .trim();
}

function abs(url) {
    if (!url) return "";
    if (url.startsWith("//")) return "https:" + url;
    if (url.startsWith("/")) return HOST + url;
    if (url.startsWith("http")) return url;
    return HOST + "/" + url;
}

function attr(html, name) {
    const re = new RegExp(name + "\\s*=\\s*[\"']([^\"']*)[\"']", "i");
    const m = html.match(re);
    return m ? m[1] : "";
}

function parseCards(html) {
    const result = [];
    const seen = {};
    const re = /<a\b[^>]*href=["']([^"']*\/(?:dianshiju|dianying|dongman|zongyi)\/[^"']+\.html?)["'][^>]*>([\s\S]*?)<\/a>/gi;
    let m;

    while ((m = re.exec(html)) !== null) {
        const url = abs(m[1]);
        if (seen[url]) continue;

        const block = m[0] + m[2];
        const title = attr(m[0], "title") || clean(block);
        const img = block.match(/<img\b[^>]*>/i);
        const pic = img ? attr(img[0], "data-src") || attr(img[0], "src") : "";

        if (!title || !url) continue;
        seen[url] = true;

        result.push({
            vod_id: url,
            vod_name: title,
            vod_pic: abs(pic),
            vod_remarks: ""
        });
    }

    return result;
}

export default class NNYy extends Spider {

    async getHtml(url) {
        return await this.net.get(url, {
            headers: {
                "User-Agent": this.net.getUserAgent(),
                "Referer": HOST + "/"
            },
            timeout: 15000
        });
    }

    async homeContent(filter) {
    return {
        class: [
            {type_id: "dianying", type_name: "电影"},
            {type_id: "dianshiju", type_name: "电视剧"},
            {type_id: "dongman", type_name: "动漫"},
            {type_id: "zongyi", type_name: "综艺"}
        ],
        list: []
    };
    }
        return {
            class: [
                {type_id: "dianying", type_name: "电影"},
                {type_id: "dianshiju", type_name: "电视剧"},
                {type_id: "dongman", type_name: "动漫"},
                {type_id: "zongyi", type_name: "综艺"}
            ]
        };
    }

    async homeVideoContent() {
        const html = await this.getHtml(HOST + "/");
        return {list: parseCards(html)};
    }

    async categoryContent(tid, pg, filter, extend) {
        const pageNo = Math.max(1, Number(pg) || 1);
        const params = new URLSearchParams();

        if (extend) {
            if (extend.country) params.set("country", extend.country);
            if (extend.genre) params.set("genre", extend.genre);
            if (extend.ob) params.set("ob", extend.ob);
        }

        if (pageNo > 1) params.set("page", String(pageNo));

        const query = params.toString();
        const url = HOST + "/" + tid + "/" + (query ? "?" + query : "");

        const html = await this.getHtml(url);
        return page(parseCards(html), pg, PAGE_SIZE);
    }

    async searchContent(key, quick, pg = "1") {
        const pageNo = Math.max(1, Number(pg) || 1);
        const url = HOST + "/so?q=" +
            encodeURIComponent(key) +
            (pageNo > 1 ? "&page=" + pageNo : "");

        const html = await this.getHtml(url);
        return page(parseCards(html), pg, PAGE_SIZE);
    }


    async detailContent(ids) {
        const rawId = Array.isArray(ids) ? ids[0] : ids;
        const detailUrl = String(rawId || "");
        const idMatch = detailUrl.match(/\/(\d+)\.html?/i);

        if (!idMatch) {
            throw new Error("无法识别努努影院的视频ID");
        }

        const videoId = idMatch[1];
        const html = await this.getHtml(detailUrl);

        // 提取影片标题、封面和简介
        let title = "";
        let pic = "";
        let desc = "";

        const h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
        const ogTitle = html.match(/<meta\b[^>]*property=["']og:title["'][^>]*>/i);
        const ogImage = html.match(/<meta\b[^>]*property=["']og:image["'][^>]*>/i);
        const description = html.match(/<meta\b[^>]*name=["']description["'][^>]*>/i);

        if (h1) title = clean(h1[1]);
        if (!title && ogTitle) title = clean(attr(ogTitle[0], "content"));
        if (!title) title = "努努影院视频";

        if (ogImage) pic = abs(attr(ogImage[0], "content"));
        if (description) desc = clean(attr(description[0], "content"));

        // 从详情页动态提取集数
        const episodeSet = new Set();
        const epRe = new RegExp("_gp/" + videoId + "/ep(\\d+)", "g");
        let epMatch;

        while ((epMatch = epRe.exec(html)) !== null) {
            episodeSet.add(Number(epMatch[1]));
        }

        // 兼容详情页直接出现 ep1、ep2 等写法
        if (episodeSet.size === 0) {
            const genericRe = /\bep(\d+)\b/gi;
            while ((epMatch = genericRe.exec(html)) !== null) {
                episodeSet.add(Number(epMatch[1]));
            }
        }

        if (episodeSet.size === 0) {
            episodeSet.add(1);
        }

        const episodes = Array.from(episodeSet).sort((a, b) => a - b);

        // 每一集单独请求播放接口，线路数量不固定
        const groups = {};
        const groupNames = {};

        for (const ep of episodes) {
            const apiUrl = HOST + "/_gp/" + videoId + "/ep" + ep;
            let data;

            try {
                data = await this.net.json(apiUrl, {
                    headers: {
                        "User-Agent": this.net.getUserAgent(),
                        "Referer": detailUrl
                    },
                    timeout: 15000
                });
            } catch (e) {
                continue;
            }

            const plays = data && data.video_plays ? data.video_plays : [];
            const content = data && data.html_content ? data.html_content : "";

            // 解析接口返回的线路按钮名称
            const labels = {};
            const buttonRe = /<button\b[^>]*onclick=["'][^"']*play_changed\((\d+)\)[^"']*["'][^>]*>([\s\S]*?)<\/button>/gi;
            let buttonMatch;

            while ((buttonMatch = buttonRe.exec(content)) !== null) {
                const index = Number(buttonMatch[1]);
                let label = clean(buttonMatch[2]);
                label = label.replace(/第?\s*\d+\s*集/g, "").trim();
                if (label) labels[index] = label;
            }

            for (let i = 0; i < plays.length; i++) {
                const item = plays[i];
                if (!item || !item.src_site) continue;

                const site = String(item.src_site);
                const label = labels[i] || site.toUpperCase();

                if (!groups[site]) {
                    groups[site] = [];
                    groupNames[site] = label;
                }

                groups[site].push({
                    episode: ep,
                    name: "第" + ep + "集",
                    id: videoId + "|" + ep + "|" + site
                });
            }
        }

        const sites = Object.keys(groups).filter(site => groups[site].length > 0);

        if (sites.length === 0) {
            throw new Error("没有获取到可用播放线路");
        }

        const playFrom = [];
        const playUrl = [];

        for (const site of sites) {
            playFrom.push(groupNames[site] || site.toUpperCase());

            const urls = groups[site].map(item => {
                return item.name + "$" + item.id;
            });

            playUrl.push(urls.join("#"));
        }

        return {
            list: [{
                vod_id: detailUrl,
                vod_name: title,
                vod_pic: pic,
                vod_content: desc,
                vod_play_from: playFrom.join("$$$"),
                vod_play_url: playUrl.join("$$$")
            }]
        };
    }

    async playerContent(flag, id, vipFlags) {
        const parts = String(id || "").split("|");

        if (parts.length < 3) {
            throw new Error("播放参数不正确");
        }

        const videoId = parts[0];
        const episode = parts[1];
        const site = parts[2];

        // 播放时重新请求该集接口，不使用固定线路或过期地址
        const apiUrl = HOST + "/_gp/" + videoId + "/ep" + episode;

        const data = await this.net.json(apiUrl, {
            headers: {
                "User-Agent": this.net.getUserAgent(),
                "Referer": HOST + "/"
            },
            timeout: 15000
        });

        const plays = data && data.video_plays ? data.video_plays : [];
        const selected = plays.find(item => item && item.src_site === site);

        if (!selected || !selected.play_data) {
            throw new Error("当前集数的这条线路暂不可用");
        }

        return {
            parse: 0,
            url: selected.play_data,
            header: {
                "Referer": HOST + "/"
            }
        };
    }
}
