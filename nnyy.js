import { Spider } from "catvod";

export default class NNYy extends Spider {
    homeContent(filter) {
        return {
            class: [
                {
                    type_id: "dianying",
                    type_name: "电影"
                }
            ]
        };
    }
}