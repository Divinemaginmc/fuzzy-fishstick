/* METADATA
{
    "name": "google_search",

    "display_name": {
        "en": "Google Search"
    },
    "description": {
        "en": "Google web search and Google Scholar search, with configurable language and result count."
    },
    "enabledByDefault": false,
    "category": "Search",
    "tools": [
        {
            "name": "search_web",
            "description": { "en": "Perform a regular Google search and return web results." },
            "parameters": [
                { "name": "query", "description": { "en": "Search query" }, "type": "string", "required": true },
                { "name": "max_results", "description": { "en": "Number of results to return (default: 10, max: 20)" }, "type": "number", "required": false },
                { "name": "language", "description": { "en": "Interface language (default: en)" }, "type": "string", "required": false },
                { "name": "region", "description": { "en": "Region parameter, e.g. us, cn (default: us)" }, "type": "string", "required": false },
                { "name": "includeLinks", "description": { "en": "Whether to include a clickable link list in results (default: false)" }, "type": "boolean", "required": false }
            ]
        },
        {
            "name": "search_scholar",
            "description": { "en": "Perform a Google Scholar search and return academic results." },
            "parameters": [
                { "name": "query", "description": { "en": "Search query" }, "type": "string", "required": true },
                { "name": "max_results", "description": { "en": "Number of results to return (default: 10, max: 20)" }, "type": "number", "required": false },
                { "name": "language", "description": { "en": "Interface language (default: en)" }, "type": "string", "required": false },
                { "name": "includeLinks", "description": { "en": "Whether to include a clickable link list in results (default: false)" }, "type": "boolean", "required": false }
            ]
        },
        {
            "name": "search_scholar_mirror",
            "description": { "en": "Use a mirror site to perform Google Scholar searches to bypass CAPTCHA checks." },
            "parameters": [
                { "name": "query", "description": { "en": "Search query" }, "type": "string", "required": true },
                { "name": "max_results", "description": { "en": "Number of results to return (default: 10, max: 20)" }, "type": "number", "required": false },
                { "name": "language", "description": { "en": "Interface language (default: en)" }, "type": "string", "required": false },
                { "name": "includeLinks", "description": { "en": "Whether to include a clickable link list in results (default: false)" }, "type": "boolean", "required": false }
            ]
        }
    ]
}*/

const googleSearch = (function () {
    type SearchParams = {
        query: string;
        max_results?: number;
        language?: string;
        region?: string;
        includeLinks?: boolean;
    };

    type ScholarSearchParams = {
        query: string;
        max_results?: number;
        language?: string;
        includeLinks?: boolean;
    };

    type GoogleSearchResult = {
        title: string;
        url: string;
        snippet: string;
        position: number;
    };

    const GOOGLE_SEARCH_URL = "https://www.google.com/search";
    const GOOGLE_SCHOLAR_URL = "https://scholar.google.com/scholar";
    const GOOGLE_SCHOLAR_MIRRORS = [
        "https://xs.cntpj.com/scholar",
    ];
    const MAX_RESULTS = 20;

    function buildUrl(base: string, params: Record<string, string>): string {
        const queryString = Object.entries(params)
            .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
            .join("&");
        return `${base}?${queryString}`;
    }

    function getHostname(rawUrl: string): string {
        const match = rawUrl.trim().match(/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\/([^/?#]+)/);
        if (!match || !match[1]) {
            return rawUrl;
        }
        const authority = match[1];
        const host = authority.includes("@") ? authority.split("@").pop() || authority : authority;
        return host.replace(/:\d+$/, "");
    }

    async function fetchHtmlViaWebVisit(url: string): Promise<VisitWebResultData> {
        const result = await Tools.Net.visit(url);
        // The result can be a string if the underlying tool returns a simple string.
        // We'll normalize it to a VisitWebResultData object.
        if (typeof result === "string") {
            return {
                url: url,
                title: "",
                content: result,
                links: [],
                toString: () => result,
            };
        }
        return result;
    }

    // The parsing step is gone; the plain text from visit is returned directly

    async function performSearch(url: string, includeLinks: boolean = false, sourceName: string) {
        try {
            const result = await fetchHtmlViaWebVisit(url);
            const content = result.content || '';

            let parts: string[] = [];
            if (result.visitKey) {
                parts.push(`visit_key: ${result.visitKey}`);
            }
            if (includeLinks && result.links && result.links.length > 0) {
                const linksLines = result.links.map((link, index) => `[${index + 1}] ${link.text}`);
                parts.push(linksLines.join('\n'));
            }
            parts.push(content);

            return {
                success: true,
                message: `${sourceName} search succeeded`,
                data: parts.join('\n\n')
            };
        } catch (error: any) {
            return {
                success: false,
                message: `${sourceName} search failed: ${error.message}`
            };
        }
    }

    async function searchWeb(params: SearchParams) {
        if (!params.query || params.query.trim() === "") {
            throw new Error("Provide a valid query parameter.");
        }
        const maxResults = Math.min(Math.max(params.max_results || 10, 1), MAX_RESULTS);
        const language = params.language || "en";
        const region = params.region || "us";
        const url = buildUrl(GOOGLE_SEARCH_URL, {
            q: params.query,
            hl: language,
            gl: region,
            num: String(maxResults),
            pws: "0",
        });

        return performSearch(url, params.includeLinks, "Google");
    }

    async function searchScholar(params: ScholarSearchParams) {
        if (!params.query || params.query.trim() === "") {
            throw new Error("Provide a valid query parameter.");
        }
        const maxResults = Math.min(Math.max(params.max_results || 10, 1), MAX_RESULTS);
        const language = params.language || "en";
        const url = buildUrl(GOOGLE_SCHOLAR_URL, {
            q: params.query,
            hl: language,
            as_sdt: "0,5",
            num: String(maxResults)
        });

        return performSearch(url, params.includeLinks, "Google Scholar");
    }

    async function searchScholarMirror(params: ScholarSearchParams) {
        if (!params.query || params.query.trim() === "") {
            throw new Error("Provide a valid query parameter.");
        }
        const maxResults = Math.min(Math.max(params.max_results || 10, 1), MAX_RESULTS);
        const language = params.language || "en";

        const mirrorUrls = GOOGLE_SCHOLAR_MIRRORS.map(mirror => buildUrl(mirror, {
            q: params.query,
            hl: language,
            as_sdt: "0,5",
            num: String(maxResults)
        }));

        if (mirrorUrls.length === 0) {
            return {
                success: false,
                message: "No Google Scholar mirror is available."
            };
        }

        let lastError: any = null;

        for (const currentUrl of mirrorUrls) {
            try {
                const searchResult = await performSearch(currentUrl, params.includeLinks, `Google Scholar mirror (${getHostname(currentUrl)})`);
                if (searchResult.success && searchResult.data) {
                    // Check for CAPTCHA in the content
                    // 人机身份验证 is the captcha marker Google serves on its Chinese pages; keep it to detect blocks.
    if (searchResult.data.includes("recaptcha") || searchResult.data.includes("人机身份验证")) {
                        throw new Error("CAPTCHA required");
                    }
                    return searchResult;
                }
                // If performSearch itself fails, it will throw and be caught below.
            } catch (error: any) {
                lastError = error;
                console.log(`Attempt with ${currentUrl} failed: ${error.message}`);
            }
        }

        return {
            success: false,
            message: `Google Scholar mirror search failed after trying every mirror: ${lastError?.message || 'Unknown error'}`
        };
    }

    async function main() {
        console.log("--- Testing Web Search ---");
        const webResult = await searchWeb({ query: "TypeScript" });
        console.log(JSON.stringify(webResult, null, 2));

        console.log("\n--- Testing Scholar Search ---");
        const scholarResult = await searchScholar({ query: "Large Language Models" });
        console.log(JSON.stringify(scholarResult, null, 2));

        console.log("\n--- Testing Scholar Mirror Search ---");
        const scholarMirrorResult = await searchScholarMirror({ query: "Quantum Computing" });
        console.log(JSON.stringify(scholarMirrorResult, null, 2));
    }

    function wrap(coreFunction: (params: any) => Promise<any>) {
        return async (params: any) => {
            // The core function expects the params object directly.
            return coreFunction(params);
        };
    }

    return {
        search_web: searchWeb,
        search_scholar: searchScholar,
        search_scholar_mirror: searchScholarMirror,
        main,
        wrap,
    };
})();

exports.search_web = googleSearch.wrap(googleSearch.search_web);
exports.search_scholar = googleSearch.wrap(googleSearch.search_scholar);
exports.search_scholar_mirror = googleSearch.wrap(googleSearch.search_scholar_mirror);
exports.main = googleSearch.main;

