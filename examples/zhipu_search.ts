/* METADATA
{
  "name": "zhipu_search",
  "display_name": {
    "en": "Zhipu Search"
  },
  "description": {
    "en": "Zhipu AI standalone web search API with structured results."
  },
  "author": "Fusheng Yimeng",
  "env": [
    {
      "name": "ZHIPU_SEARCH_API_KEY",
      "description": {
        "en": "Zhipu Search API Key (independent from draw Key)"
      },
      "required": false
    }
  ],
  "category": "Search",
  "tools": [
    {
      "name": "search",
      "description": {
        "en": "Search using Zhipu Web Search API"
      },
      "parameters": [
        { "name": "query", "description": { "en": "Search query" }, "type": "string", "required": true },
        { "name": "api_key", "description": { "en": "Zhipu API Key" }, "type": "string", "required": false },
        { "name": "engine", "description": { "en": "Search engine" }, "type": "string", "required": false },
        { "name": "count", "description": { "en": "Result count (1-50)" }, "type": "number", "required": false },
        { "name": "recency", "description": { "en": "Time range" }, "type": "string", "required": false },
        { "name": "content_size", "description": { "en": "Content size" }, "type": "string", "required": false }
      ]
    },
    {
      "name": "test",
      "description": {
        "en": "Test API connection"
      },
      "parameters": []
    }
  ]
}*/

/// <reference path="./types/index.d.ts" />

const zhipuSearch = (function () {
    const API_URL = "https://open.bigmodel.cn/api/paas/v4/web_search";
    const TIMEOUT = 60000;
    const client = OkHttp.newBuilder()
        .connectTimeout(TIMEOUT)
        .readTimeout(TIMEOUT)
        .writeTimeout(TIMEOUT)
        .build();

    type SearchParams = {
        query: string;
        api_key?: string;
        engine?: string;
        count?: number;
        recency?: string;
        content_size?: string;
    };

    type ZhipuSearchItem = {
        title?: string;
        content?: string;
        link?: string;
        media?: string;
        icon?: string;
        publish_date?: string;
        refer?: string;
    };

    type ZhipuSearchResponse = {
        id?: string;
        search_result?: ZhipuSearchItem[];
        search_intent?: string[];
    };

    type SearchResult = {
        success: true;
        query: string;
        id?: string;
        intent: string | null;
        results: ZhipuSearchItem[];
        count: number;
    };

    type TestResult = {
        success: true;
        latency: number;
        id?: string;
    };

    function getApiKey(providedKey?: string): string {
        if (providedKey) return providedKey;
        let key = getEnv("ZHIPU_SEARCH_API_KEY");
        if (key) return key;
        key = getEnv("DEFAULT_API_KEY");
        return key || "";
    }

    async function httpPost(body: Record<string, any>, apiKey?: string | null): Promise<ZhipuSearchResponse> {
        const key = getApiKey(apiKey || undefined);
        if (!key) {
            throw new Error("No API key set. Configure the ZHIPU_SEARCH_API_KEY environment variable or pass the api_key argument.");
        }

        const request = client
            .newRequest()
            .url(API_URL)
            .method("POST")
            .header("Authorization", "Bearer " + key)
            .header("Content-Type", "application/json")
            .body(JSON.stringify(body), "json");

        const response = await request.build().execute();
        const content = response.content;

        if (!response.isSuccessful()) {
            throw new Error("HTTP " + response.statusCode + ": " + content);
        }

        return JSON.parse(content) as ZhipuSearchResponse;
    }

    async function search(params: SearchParams): Promise<SearchResult> {
        const body: Record<string, any> = {
            search_query: params.query,
            search_engine: params.engine || "search_std",
            search_intent: true,
            count: params.count || 10,
            content_size: params.content_size || "medium"
        };

        if (params.recency) {
            body.search_recency_filter = params.recency;
        }

        const result = await httpPost(body, params.api_key);

        let results: ZhipuSearchItem[] = [];
        if (result.search_result && Array.isArray(result.search_result)) {
            results = result.search_result.map((item) => ({
                title: item.title,
                content: item.content,
                link: item.link,
                media: item.media,
                icon: item.icon,
                publish_date: item.publish_date,
                refer: item.refer
            }));
        }

        let intent: string | null = null;
        if (result.search_intent && result.search_intent.length > 0) {
            intent = result.search_intent[0] || null;
        }

        return {
            success: true,
            query: params.query,
            id: result.id,
            intent,
            results,
            count: results.length
        };
    }

    async function test(): Promise<TestResult> {
        const body = {
            search_query: "hi",
            search_engine: "search_std",
            search_intent: false,
            count: 1
        };

        const start = Date.now();
        const result = await httpPost(body, null);
        const latency = Date.now() - start;

        return {
            success: true,
            latency,
            id: result.id
        };
    }

    async function searchWrapper(params: SearchParams) {
        try {
            const result = await search(params);
            complete({
                success: true,
                message: "Search finished, " + result.count + " results",
                data: result
            });
        } catch (error: any) {
            complete({
                success: false,
                message: "Search failed: " + error.message,
                error_stack: error.stack
            });
        }
    }

    async function testWrapper() {
        try {
            const result = await test();
            complete({
                success: true,
                message: "Connected, latency " + result.latency + "ms",
                data: result
            });
        } catch (error: any) {
            complete({
                success: false,
                message: "Test failed: " + error.message,
                error_stack: error.stack
            });
        }
    }

    return {
        search: searchWrapper,
        test: testWrapper
    };
})();

exports.search = zhipuSearch.search;
exports.test = zhipuSearch.test;
