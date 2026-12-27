import { Spider } from "catvod";

export default class NNYy extends Spider {
    homeContent(filter) {
        return {
            class: [
                { type_id: "dianying", type_name: "电影" },
                { type_id: "dianshiju", type_name: "电视剧" },
                { type_id: "dongman", type_name: "动漫" },
                { type_id: "zongyi", type_name: "综艺" }
            ]
        };
    }
}