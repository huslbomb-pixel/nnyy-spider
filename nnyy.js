
import { Spider } from "catvod";

export default class NNYy extends Spider {
    homeContent(filter) {
        const years = [];
        for (let y = 2026; y >= 2011; y--) {
            years.push({ n: String(y), v: String(y) });
        }
        years.push({ n: "2010以前", v: "2010" });

        const countries = [
            { n: "全部", v: "" },
            { n: "中国", v: "cn" },
            { n: "香港", v: "hk" },
            { n: "台湾", v: "tw" },
            { n: "美国", v: "us" },
            { n: "韩国", v: "kr" },
            { n: "日本", v: "jp" },
            { n: "英国", v: "gb" },
            { n: "法国", v: "fr" },
            { n: "印度", v: "in" }
        ];

        const genres = [
            { n: "全部", v: "" },
            { n: "爱情", v: "ai-qing" },
            { n: "喜剧", v: "xi-ju" },
            { n: "动作", v: "dong-zuo" },
            { n: "科幻", v: "ke-huan" },
            { n: "悬疑", v: "xuan-yi" },
            { n: "犯罪", v: "fan-zui" },
            { n: "恐怖", v: "kong-bu" },
            { n: "剧情", v: "ju-qing" },
            { n: "动画", v: "dong-hua" },
            { n: "搞笑", v: "gao-xiao" }
        ];

        const sorts = [
            { n: "时间排序", v: "" },
            { n: "人气排序", v: "click" },
            { n: "评分排序", v: "rating" }
        ];

        const makeFilters = () => [
            { key: "country", name: "地区", value: countries },
            { key: "genre", name: "类型", value: genres },
            {
                key: "year",
                name: "年代",
                value: [{ n: "全部", v: "" }, ...years]
            },
            { key: "ob", name: "排序", value: sorts }
        ];

        return {
            class: [
                { type_id: "1", type_name: "电影" },
                { type_id: "2", type_name: "电视剧" },
                { type_id: "3", type_name: "动漫" },
                { type_id: "4", type_name: "综艺" }
            ],
            filters: {
                "1": makeFilters(),
                "2": makeFilters(),
                "3": makeFilters(),
                "4": makeFilters()
            }
        };
    }

    clean(s) {
        return String(s || "")
            .replace(/<script[\s\S]*?<\/script>/gi, "")
            .replace(/<style[\s\S]*?<\/style>/gi, "")
            .replace(/<[^>]+>/g, " ")
            .replace(/&nbsp;|&#160;/gi, " ")
            .replace(/&amp;/gi, "&")
            .replace(/&quot;/gi, '"')
            .replace(/&#39;|&apos;/gi, "'")
            .replace(/&lt;/gi, "<")
            .replace(/&gt;/gi, ">")
            .replace(/\s+/g, " ")
            .trim();
    }

    parseSearchList(html) {
        const imgs = [...html.matchAll(/<img\b[^>]*>/gi)];
        const list = [];

        for (const m of imgs) {
            const tag = m[0];

            const attr = (source, name) => {
                const re = new RegExp(
                    "\\b" + name + "\\s*=\\s*[\"']([^\"']*)[\"']",
                    "i"
                );
                return (source.match(re) || [])[1] || "";
            };

            const name = this.clean(attr(tag, "alt"));
            const pic = (
                attr(tag, "data-src") ||
                attr(tag, "data-original") ||
                attr(tag, "src")
            ).trim();

            if (!name || !pic || /努努影院|logo/i.test(name)) continue;

            let href = "";
            const anchorStart = html.lastIndexOf("<a", m.index);
            const anchorEnd = html.lastIndexOf("</a>", m.index);

            if (anchorStart >= 0 && anchorStart > anchorEnd) {
                const anchorTag = html.slice(
                    anchorStart,
                    html.indexOf(">", anchorStart) + 1
                );
                href = attr(anchorTag, "href");
            }

            if (!href || /^(javascript:|#)/i.test(href)) continue;

            const vodId = /^https?:\/\//i.test(href)
                ? href
                : "https://nnyy.in" +
                    (href.startsWith("/") ? href : "/" + href);

            if (!/\/\d+\.html(?:\?|$)/i.test(vodId)) continue;

            const picUrl = /^https?:\/\//i.test(pic)
                ? pic
                : "https://nnyy.in" +
                    (pic.startsWith("/") ? pic : "/" + pic);

            if (list.some(v => v.vod_id === vodId)) continue;

            list.push({
                vod_id: vodId,
                vod_name: name,
                vod_pic: picUrl,
                vod_remarks: ""
            });
        }

        return list;
    }

    async searchContent(key, quick) {
        const keyword = String(key || "").trim();
        if (!keyword) return { list: [] };

        const url = "https://nnyy.in/so?q=" +
            encodeURIComponent(keyword);

        try {
            const res = await this.net.req(url);
            return {
                list: this.parseSearchList(String(res.content || ""))
            };
        } catch (e) {
            return { list: [] };
        }
    }

    async categoryContent(tid, pg, filter, extend) {
        const paths = {
            "1": "dianying",
            "2": "dianshiju",
            "3": "dongman",
            "4": "zongyi"
        };

        const path = paths[String(tid)] || "dianying";
        const page = Math.max(1, Number(pg) || 1);

        // 每批抓取两页
        const batchSize = 2;
        const startPage = (page - 1) * batchSize + 1;

        const params = extend && typeof extend === "object"
            ? extend
            : {};

        const query = [];

        for (const key of ["country", "genre", "year", "ob"]) {
            const value = params[key];

            if (
                value !== undefined &&
                value !== null &&
                String(value) !== ""
            ) {
                query.push(
                    encodeURIComponent(key) +
                    "=" +
                    encodeURIComponent(String(value))
                );
            }
        }

        const makeUrl = sitePage =>
            "https://nnyy.in/" + path +
            (sitePage > 1 ? "/page/" + sitePage + "/" : "/") +
            (query.length ? "?" + query.join("&") : "");

        const parseList = html => {
            const imgs = [
                ...String(html || "").matchAll(/<img\b[^>]*>/gi)
            ];

            const list = [];

            for (const m of imgs) {
                const tag = m[0];

                const attr = name => {
                    const re = new RegExp(
                        "\\b" + name + "\\s*=\\s*[\"']([^\"']*)[\"']",
                        "i"
                    );
                    return (tag.match(re) || [])[1] || "";
                };

                const name = attr("alt").trim();

                const pic = (
                    attr("data-src") ||
                    attr("data-original") ||
                    attr("src")
                ).trim();

                if (!name || !pic || /努努影院|logo/i.test(name)) {
                    continue;
                }

                const match = pic.match(
                    /\/nnimg2\/(\d+)\.(?:jpg|jpeg|png|webp)/i
                );

                if (!match) continue;

                const id = match[1];

                const detailUrl =
                    "https://nnyy.in/" + path + "/" + id + ".html";

                const picUrl = /^https?:\/\//i.test(pic)
                    ? pic
                    : "https://nnyy.in" + pic;

                if (list.some(v => v.vod_id === detailUrl)) {
                    continue;
                }

                list.push({
                    vod_id: detailUrl,
                    vod_name: name,
                    vod_pic: picUrl,
                    vod_remarks: ""
                });
            }

            return list;
        };

        // 并行请求连续两页
        const pages = Array.from(
            { length: batchSize },
            (_, i) => startPage + i
        );

        const results = await Promise.all(
            pages.map(async sitePage => {
                try {
                    const res = await this.net.req(makeUrl(sitePage));
                    return parseList(res.content);
                } catch (e) {
                    return [];
                }
            })
        );

        // 合并并去重
        const list = [];
        const seen = new Set();

        for (const items of results) {
            for (const item of items) {
                if (seen.has(item.vod_id)) continue;

                seen.add(item.vod_id);
                list.push(item);
            }
        }

        return { list };
    }

    async getPlayData(id, slug) {
        const match = String(id).match(/(\d+)\.html/i);
        if (!match) return [];

        const url = "https://nnyy.in/_gp/" +
            match[1] + "/" + slug;

        try {
            const res = await this.net.req(url);
            const content = res.content;

            const data = typeof content === "string"
                ? JSON.parse(content)
                : content;

            return Array.isArray(data.video_plays)
                ? data.video_plays
                : [];
        } catch (e) {
            return [];
        }
    }

    async getPlayBundle(id, slug) {
        const match = String(id).match(/(\d+)\.html/i);
        if (!match) return { plays: [], labels: [] };

        const url = "https://nnyy.in/_gp/" +
            match[1] + "/" + slug;

        try {
            const res = await this.net.req(url);
            const content = res.content;

            const data = typeof content === "string"
                ? JSON.parse(content)
                : content;

            const html = String(data.html_content || "");
            const labels = [
                ...html.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi)
            ].map(m => this.clean(m[1]));

            return {
                plays: Array.isArray(data.video_plays)
                    ? data.video_plays
                    : [],
                labels
            };
        } catch (e) {
            return { plays: [], labels: [] };
        }
    }

    chineseNumber(value) {
        const s = String(value || "");
        const digits = {
            "零": 0, "〇": 0,
            "一": 1, "二": 2, "两": 2,
            "三": 3, "四": 4, "五": 5,
            "六": 6, "七": 7,
            "八": 8, "九": 9
        };

        if (/^\d+$/.test(s)) return Number(s);
        if (s === "十") return 10;

        if (s.includes("十")) {
            const parts = s.split("十");
            const tens = parts[0]
                ? (digits[parts[0]] || 0)
                : 1;
            const ones = parts[1]
                ? (digits[parts[1]] || 0)
                : 0;
            return tens * 10 + ones;
        }

        if (s.length === 1 && digits[s] !== undefined) {
            return digits[s];
        }

        return 0;
    }

    parseVarietyEpisodes(html) {
        const episodes = [];
        const seen = new Set();

        const add = (slug, name) => {
            if (!slug || seen.has(slug)) return;
            seen.add(slug);
            episodes.push({ slug, name });
        };

        const slugMatches = html.matchAll(
            /<li\b[^>]*ep_slug\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/li>/gi
        );

        for (const m of slugMatches) {
            const slug = m[1].trim();
            const name = this.clean(m[2]);
            add(slug, name || slug);
        }

        if (episodes.length) return episodes;

        const liMatches = html.matchAll(
            /<li\b[^>]*>([\s\S]*?)<\/li>/gi
        );

        for (const m of liMatches) {
            const label = this.clean(m[1]);
            const dateMatch = label.match(/20\d{6}/);

            if (dateMatch) {
                const date = dateMatch[0];
                add(date, date);
            }
        }

        if (episodes.length) return episodes;

        const liMatches2 = html.matchAll(
            /<li\b[^>]*>([\s\S]*?)<\/li>/gi
        );

        for (const m of liMatches2) {
            const label = this.clean(m[1]);

            const match = label.match(
                /第\s*([0-9零〇一二两三四五六七八九十]+)\s*集/i
            );

            if (!match) continue;

            const number = this.chineseNumber(match[1]);
            if (number < 1 || number > 300) continue;

            add(
                "ep" + number,
                "第" + String(number).padStart(2, "0") + "集"
            );
        }

        return episodes;
    }

    async detailContent(ids) {
        const list = [];

        const sourceNames = {
            gszy: "GS",
            jszy: "JS",
            xlzy: "XL",
            bdzy2: "BD",
            mdzy: "MD",
            ikzy: "IK",
            bfzy: "BF",
            lzzy: "LZ",
            ffzy: "FF",
            snzy: "SN",
            yhzy: "YH",
            wjzy2: "WJ",
            ukzy: "UK",
            hnzy: "HN",
            jyzy: "JY"
        };

        for (const id of ids) {
            const url = String(id);
            const res = await this.net.req(url);
            const html = String(res.content || "");
            const text = this.clean(html);

            const titleMatch = html.match(
                /<title[^>]*>([\s\S]*?)<\/title>/i
            );

            const title = titleMatch
                ? this.clean(titleMatch[1])
                    .replace(/\s*[-_|]\s*努努影院.*/i, "")
                : "";

            const get = key => {
                const re = new RegExp(
                    key + "\\s*[:：]?\\s*([\\s\\S]*?)(?=导演\\s*[:：]|主演\\s*[:：]|类型\\s*[:：]|制片国家/地区\\s*[:：]|又名\\s*[:：]|剧情简介\\s*[:：]|$)",
                    "i"
                );
                const m = text.match(re);
                return m ? m[1].trim() : "";
            };

            let intro = "";
            const introMatch = text.match(
                /剧情简介\s*[:：]\s*([\s\S]*)$/i
            );

            if (introMatch) {
                intro = introMatch[1].split(
                    /播放线路|猜你喜欢|©|&copy;|努努影院/i
                )[0].trim();
            }

            const num = url.match(/(\d+)\.html/i);
            const pic = num
                ? "https://nnyy.in/nnimg2/" + num[1] + ".jpg"
                : "";

            const isTV = /\/dianshiju\//i.test(url);
            const isAnime = /\/dongman\//i.test(url);
            const isVariety = /\/zongyi\//i.test(url);
            const isSerial = isTV || isAnime;

            let episodes = [];

            if (isVariety) {
                episodes = this.parseVarietyEpisodes(html);
            } else if (isSerial) {
                const seen = new Set();

                const liMatches = html.matchAll(
                    /<li\b[^>]*ep_slug\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/li>/gi
                );

                for (const m of liMatches) {
                    const slug = m[1].trim();
                    const label = this.clean(m[2]);

                    if (!slug || seen.has(slug)) continue;
                    seen.add(slug);

                    episodes.push({
                        slug,
                        name: label || slug
                    });
                }

                if (!episodes.length) {
                    for (let i = 1; i <= 30; i++) {
                        episodes.push({
                            slug: "ep" + i,
                            name: "第" + String(i).padStart(2, "0") + "集"
                        });
                    }
                }
            } else {
                episodes = [
                    { slug: "zheng_pian", name: "正片" },
                    { slug: "other", name: "其他" }
                ];
            }

            const sourceMap = {};
            const batchSize = 6;

            for (let i = 0; i < episodes.length; i += batchSize) {
                const batch = episodes.slice(i, i + batchSize);

                const results = await Promise.all(
                    batch.map(async ep => {
                        if (isVariety) {
                            return {
                                episode: ep,
                                bundle: await this.getPlayBundle(url, ep.slug)
                            };
                        }

                        return {
                            episode: ep,
                            plays: await this.getPlayData(url, ep.slug)
                        };
                    })
                );

                for (const result of results) {
                    const plays = isVariety
                        ? result.bundle.plays
                        : result.plays;

                    for (let index = 0; index < plays.length; index++) {
                        const item = plays[index];

                        if (!item.play_data || !item.src_site) continue;

                        const source = item.src_site;

                        if (!sourceMap[source]) {
                            sourceMap[source] = [];
                        }

                        let episodeName = result.episode.name;

                        if (isVariety) {
                            episodeName =
                                result.bundle.labels[index] ||
                                (sourceNames[source] || source.toUpperCase()) +
                                " " + result.episode.name;
                        }

                        const duplicate = sourceMap[source].some(
                            ep => ep.name === episodeName &&
                                ep.url === item.play_data
                        );

                        if (duplicate) continue;

                        sourceMap[source].push({
                            name: episodeName,
                            url: item.play_data
                        });
                    }
                }
            }

            const playFrom = [];
            const playUrl = [];

            for (const source of Object.keys(sourceMap)) {
                const eps = sourceMap[source];
                if (!eps || !eps.length) continue;

                playFrom.push(
                    sourceNames[source] || source.toUpperCase()
                );

                playUrl.push(
                    eps.map(ep => ep.name + "$" + ep.url).join("#")
                );
            }

            list.push({
                vod_id: url,
                vod_name: title,
                vod_pic: pic,
                vod_year: (text.match(/\((\d{4})\)/) || [])[1] || "",
                vod_director: get("导演"),
                vod_actor: get("主演"),
                vod_area: get("制片国家/地区"),
                vod_type: get("类型"),
                vod_content: intro,
                vod_play_from: playFrom.join("$$$"),
                vod_play_url: playUrl.join("$$$")
            });
        }

        return { list };
    }

    async playerContent(flag, id, vipFlags) {
        const url = String(id || "");

        if (!/^https?:\/\/.+\.m3u8(?:$|\?)/i.test(url)) {
            return {
                parse: 1,
                url: url
            };
        }

        return {
            parse: 0,
            url: url,
            header: {
                "Referer": "https://nnyy.in/",
                "User-Agent": "Mozilla/5.0"
            }
        };
    }
}
