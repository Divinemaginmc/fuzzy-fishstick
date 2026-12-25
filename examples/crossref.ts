/* METADATA
{
    "name": "crossref",
    "display_name": {
        "en": "Crossref Academic Literature Search"
    },
    "description": {
        "en": "Crossref scholarly literature search tools: query by DOI, keyword, author, title, ISSN, and retrieve publication metadata."
    },
    "category": "Search",
    "enabledByDefault": true,
    "tools": [
        {
            "name": "search_by_doi",
            "description": { "en": "Query article details by DOI (Digital Object Identifier)." },
            "parameters": [
                {
                    "name": "doi",
                    "description": { "en": "DOI identifier, e.g. '10.1038/nature12373'" },
                    "type": "string",
                    "required": true
                }
            ]
        },
        {
            "name": "search_by_keyword",
            "description": { "en": "Search scholarly articles by keyword." },
            "parameters": [
                {
                    "name": "query",
                    "description": { "en": "Search query keyword(s)" },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "rows",
                    "description": { "en": "Number of results to return (default: 10, max: 100)" },
                    "type": "number",
                    "required": false
                },
                {
                    "name": "sort",
                    "description": { "en": "Sort mode. Options: 'relevance', 'score', 'updated', 'deposited', 'indexed', 'published'." },
                    "type": "string",
                    "required": false
                },
                {
                    "name": "order",
                    "description": { "en": "Sort order: 'asc' or 'desc' (default: 'desc')." },
                    "type": "string",
                    "required": false
                }
            ]
        },
        {
            "name": "search_by_author",
            "description": { "en": "Search articles by author name." },
            "parameters": [
                {
                    "name": "author",
                    "description": { "en": "Author name" },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "rows",
                    "description": { "en": "Number of results to return (default: 10, max: 100)" },
                    "type": "number",
                    "required": false
                }
            ]
        },
        {
            "name": "search_by_title",
            "description": { "en": "Search articles by title." },
            "parameters": [
                {
                    "name": "title",
                    "description": { "en": "Article title or title keyword(s)" },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "rows",
                    "description": { "en": "Number of results to return (default: 10, max: 100)" },
                    "type": "number",
                    "required": false
                }
            ]
        },
        {
            "name": "search_by_issn",
            "description": { "en": "Search articles published in a journal by ISSN." },
            "parameters": [
                {
                    "name": "issn",
                    "description": { "en": "Journal ISSN identifier, e.g. '1476-4687'" },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "rows",
                    "description": { "en": "Number of results to return (default: 10, max: 100)" },
                    "type": "number",
                    "required": false
                }
            ]
        }
    ]
}*/
const CrossrefSearch = (function () {
    const BASE_URL = "https://api.crossref.org";
    const DEFAULT_ROWS = 10;
    const MAX_ROWS = 100;

    function buildQueryString(params: Record<string, string>): string {
        return Object.entries(params)
            .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
            .join("&");
    }

    type SearchByDoiParams = {
        doi: string;
    };

    type SearchByKeywordParams = {
        query: string;
        rows?: number;
        sort?: string;
        order?: string;
    };

    type SearchByAuthorParams = {
        author: string;
        rows?: number;
    };

    type SearchByTitleParams = {
        title: string;
        rows?: number;
    };

    type SearchByISSNParams = {
        issn: string;
        rows?: number;
    };

    /**
     * Format the author information
     */
    function formatAuthors(authors: any[]): string {
        if (!authors || authors.length === 0) return "N/A";
        return authors
            .slice(0, 5) // show only the first five authors
            .map((author: any) => {
                const given = author.given || "";
                const family = author.family || "";
                return `${given} ${family}`.trim();
            })
            .filter(name => name.length > 0)
            .join(", ");
    }

    /**
     * Format a date
     */
    function formatDate(dateParts: number[][]): string {
        if (!dateParts || dateParts.length === 0 || !dateParts[0]) return "N/A";
        const parts = dateParts[0];
        if (parts.length === 1) return `${parts[0]}`;
        if (parts.length === 2) return `${parts[0]}-${String(parts[1]).padStart(2, '0')}`;
        if (parts.length === 3) return `${parts[0]}-${String(parts[1]).padStart(2, '0')}-${String(parts[2]).padStart(2, '0')}`;
        return "N/A";
    }

    /**
     * Format a single article
     */
    function formatArticle(item: any, index?: number): string {
        const lines: string[] = [];

        if (index !== undefined) {
            lines.push(`\n=== Article ${index + 1} ===`);
        }

        // title
        const title = item.title && item.title.length > 0 ? item.title[0] : "No Title";
        lines.push(`Title: ${title}`);

        // DOI
        if (item.DOI) {
            lines.push(`DOI: ${item.DOI}`);
            lines.push(`URL: https://doi.org/${item.DOI}`);
        }

        // authors
        const authors = formatAuthors(item.author);
        lines.push(`Authors: ${authors}`);

        // published
        const publishedDate = formatDate(item.published?.['date-parts'] || item['published-print']?.['date-parts'] || item['published-online']?.['date-parts']);
        lines.push(`Published: ${publishedDate}`);

        // journal or proceedings
        if (item['container-title'] && item['container-title'].length > 0) {
            lines.push(`Journal/Conference: ${item['container-title'][0]}`);
        }

        // ISSN
        if (item.ISSN && item.ISSN.length > 0) {
            lines.push(`ISSN: ${item.ISSN.join(', ')}`);
        }

        // publisher
        if (item.publisher) {
            lines.push(`Publisher: ${item.publisher}`);
        }

        // type
        if (item.type) {
            lines.push(`Type: ${item.type}`);
        }

        // citation count
        if (item['is-referenced-by-count'] !== undefined) {
            lines.push(`Citations: ${item['is-referenced-by-count']}`);
        }

        // abstract, when present
        if (item.abstract) {
            // strip the HTML tags
            const abstractText = item.abstract.replace(/<[^>]*>/g, '');
            lines.push(`Abstract: ${abstractText.substring(0, 500)}${abstractText.length > 500 ? '...' : ''}`);
        }

        return lines.join('\n');
    }

    /**
     * Look an article up by DOI
     */
    async function searchByDoi(params: SearchByDoiParams): Promise<any> {
        const { doi } = params;

        if (!doi || doi.trim() === "") {
            return {
                success: false,
                message: "Provide a valid DOI"
            };
        }

        try {
            const url = `${BASE_URL}/works/${encodeURIComponent(doi)}`;
            const client = OkHttp.newClient();
            const response = await client.get(url, {
                'User-Agent': 'Vexia/1.0 (mailto:support@example.com)'
            });

            if (!response.isSuccessful()) {
                return {
                    success: false,
                    message: `Query failed: HTTP ${response.statusCode} - ${response.statusMessage}`
                };
            }

            const data = response.json();

            if (data.status === "ok" && data.message) {
                const article = formatArticle(data.message);
                return {
                    success: true,
                    message: "Query succeeded",
                    data: article
                };
            } else {
                return {
                    success: false,
                    message: "No article found for that DOI"
                };
            }
        } catch (error: any) {
            return {
                success: false,
                message: `Query failed: ${error.message}`
            };
        }
    }

    /**
     * Search articles by keyword
     */
    async function searchByKeyword(params: SearchByKeywordParams): Promise<any> {
        const { query, rows = DEFAULT_ROWS, sort = "relevance", order = "desc" } = params;

        if (!query || query.trim() === "") {
            return {
                success: false,
                message: "Provide a valid search keyword"
            };
        }

        const actualRows = Math.min(Math.max(rows, 1), MAX_ROWS);

        try {
            const queryString = buildQueryString({
                query: query,
                rows: String(actualRows),
                sort: sort,
                order: order
            });

            const url = `${BASE_URL}/works?${queryString}`;
            const client = OkHttp.newClient();
            const response = await client.get(url, {
                'User-Agent': 'Vexia/1.0 (mailto:support@example.com)'
            });

            if (!response.isSuccessful()) {
                return {
                    success: false,
                    message: `Search failed: HTTP ${response.statusCode} - ${response.statusMessage}`
                };
            }

            const data = response.json();

            if (data.status === "ok" && data.message && data.message.items) {
                const items = data.message.items;
                const totalResults = data.message['total-results'];

                const results = items.map((item: any, index: number) => formatArticle(item, index));

                const summary = `Found ${totalResults} results (showing ${items.length}):\n${results.join('\n\n')}`;

                return {
                    success: true,
                    message: "Search succeeded",
                    data: summary,
                    total: totalResults,
                    count: items.length
                };
            } else {
                return {
                    success: false,
                    message: "No matching articles"
                };
            }
        } catch (error: any) {
            return {
                success: false,
                message: `Search failed: ${error.message}`
            };
        }
    }

    /**
     * Search articles by author
     */
    async function searchByAuthor(params: SearchByAuthorParams): Promise<any> {
        const { author, rows = DEFAULT_ROWS } = params;

        if (!author || author.trim() === "") {
            return {
                success: false,
                message: "Provide a valid author name"
            };
        }

        const actualRows = Math.min(Math.max(rows, 1), MAX_ROWS);

        try {
            const queryString = buildQueryString({
                'query.author': author,
                rows: String(actualRows)
            });

            const url = `${BASE_URL}/works?${queryString}`;
            const client = OkHttp.newClient();
            const response = await client.get(url, {
                'User-Agent': 'Vexia/1.0 (mailto:support@example.com)'
            });

            if (!response.isSuccessful()) {
                return {
                    success: false,
                    message: `Search failed: HTTP ${response.statusCode} - ${response.statusMessage}`
                };
            }

            const data = response.json();

            if (data.status === "ok" && data.message && data.message.items) {
                const items = data.message.items;
                const totalResults = data.message['total-results'];

                const results = items.map((item: any, index: number) => formatArticle(item, index));

                const summary = `Found ${totalResults} results for author "${author}" (showing ${items.length}):\n${results.join('\n\n')}`;

                return {
                    success: true,
                    message: "Search succeeded",
                    data: summary,
                    total: totalResults,
                    count: items.length
                };
            } else {
                return {
                    success: false,
                    message: `No articles found by "${author}"`
                };
            }
        } catch (error: any) {
            return {
                success: false,
                message: `Search failed: ${error.message}`
            };
        }
    }

    /**
     * Search articles by title
     */
    async function searchByTitle(params: SearchByTitleParams): Promise<any> {
        const { title, rows = DEFAULT_ROWS } = params;

        if (!title || title.trim() === "") {
            return {
                success: false,
                message: "Provide a valid article title"
            };
        }

        const actualRows = Math.min(Math.max(rows, 1), MAX_ROWS);

        try {
            const queryString = buildQueryString({
                'query.title': title,
                rows: String(actualRows)
            });

            const url = `${BASE_URL}/works?${queryString}`;
            const client = OkHttp.newClient();
            const response = await client.get(url, {
                'User-Agent': 'Vexia/1.0 (mailto:support@example.com)'
            });


            const data = response.json();

            if (data.status === "ok" && data.message && data.message.items) {
                const items = data.message.items;
                const totalResults = data.message['total-results'];

                const results = items.map((item: any, index: number) => formatArticle(item, index));

                const summary = `Found ${totalResults} results matching title "${title}" (showing ${items.length}):\n${results.join('\n\n')}`;

                return {
                    success: true,
                    message: "Search succeeded",
                    data: summary,
                    total: totalResults,
                    count: items.length
                };
            } else {
                return {
                    success: false,
                    message: `No articles whose title contains "${title}"`
                };
            }
        } catch (error: any) {
            return {
                success: false,
                message: `Search failed: ${error.message}`
            };
        }
    }

    /**
     * Look up journal articles by ISSN
     */
    async function searchByISSN(params: SearchByISSNParams): Promise<any> {
        const { issn, rows = DEFAULT_ROWS } = params;

        if (!issn || issn.trim() === "") {
            return {
                success: false,
                message: "Provide a valid ISSN"
            };
        }

        const actualRows = Math.min(Math.max(rows, 1), MAX_ROWS);

        try {
            const url = `${BASE_URL}/journals/${encodeURIComponent(issn)}/works?rows=${actualRows}`;
            const client = OkHttp.newClient();
            const response = await client.get(url, {
                'User-Agent': 'Vexia/1.0 (mailto:support@example.com)'
            });

            if (!response.isSuccessful()) {
                return {
                    success: false,
                    message: `Query failed: HTTP ${response.statusCode} - ${response.statusMessage}`
                };
            }

            const data = response.json();

            if (data.status === "ok" && data.message && data.message.items) {
                const items = data.message.items;
                const totalResults = data.message['total-results'];

                const results = items.map((item: any, index: number) => formatArticle(item, index));

                const summary = `Found ${totalResults} articles from journal ISSN ${issn} (showing ${items.length}):\n${results.join('\n\n')}`;

                return {
                    success: true,
                    message: "Query succeeded",
                    data: summary,
                    total: totalResults,
                    count: items.length
                };
            } else {
                return {
                    success: false,
                    message: `No articles found for the journal with ISSN "${issn}"`
                };
            }
        } catch (error: any) {
            return {
                success: false,
                message: `Query failed: ${error.message}`
            };
        }
    }

    /**
     * Wrapper that handles errors uniformly
     */
    async function wrapToolExecution(func: (params: any) => Promise<any>, params: any) {
        try {
            const result = await func(params);
            complete(result);
        } catch (error: any) {
            console.error(`Tool execution failed`, error);
            complete({
                success: false,
                message: `Unexpected error while running the tool: ${error.message}`,
            });
        }
    }

    /**
     * Self-test
     */
    async function main() {
        console.log("=== Crossref API test ===\n");

        // test 1: query by DOI
        console.log("1. Testing the DOI query...");
        const doiResult = await searchByDoi({ doi: "10.1038/nature12373" });
        console.log(JSON.stringify(doiResult, null, 2));
        console.log("\n");

        // test 2: search by keyword
        console.log("2. Testing the keyword search...");
        const keywordResult = await searchByKeyword({ query: "machine learning", rows: 3 });
        console.log(JSON.stringify(keywordResult, null, 2));
        console.log("\n");

        // test 3: search by author
        console.log("3. Testing the author search...");
        const authorResult = await searchByAuthor({ author: "John Smith", rows: 3 });
        console.log(JSON.stringify(authorResult, null, 2));
        console.log("\n");

        // test 4: search by title
        console.log("4. Testing the title search...");
        const titleResult = await searchByTitle({ title: "neural networks", rows: 3 });
        console.log(JSON.stringify(titleResult, null, 2));
        console.log("\n");

        console.log("=== Test finished ===");
    }

    return {
        search_by_doi: (params: any) => wrapToolExecution(searchByDoi, params),
        search_by_keyword: (params: any) => wrapToolExecution(searchByKeyword, params),
        search_by_author: (params: any) => wrapToolExecution(searchByAuthor, params),
        search_by_title: (params: any) => wrapToolExecution(searchByTitle, params),
        search_by_issn: (params: any) => wrapToolExecution(searchByISSN, params),
        main,
    };
})();

// Export the tool functions
exports.search_by_doi = CrossrefSearch.search_by_doi;
exports.search_by_keyword = CrossrefSearch.search_by_keyword;
exports.search_by_author = CrossrefSearch.search_by_author;
exports.search_by_title = CrossrefSearch.search_by_title;
exports.search_by_issn = CrossrefSearch.search_by_issn;
exports.main = CrossrefSearch.main;
