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

    categoryContent(tid, pg) {
        return {
            list: [{
                vod_id: "test",
                vod_name: "分类接口测试成功",
                vod_pic: "",
                vod_remarks: "固定测试数据"
            }]
        };
    }
}