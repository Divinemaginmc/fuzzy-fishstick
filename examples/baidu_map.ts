/*
METADATA
{
    "name": "baidu_map",
    "display_name": {
        "en": "Baidu Map Tools"
    },
    "description": { "en": "A Baidu Maps toolkit that provides AOI (Area of Interest) data access. It supports querying AOI boundary coordinates by geographic range and location-based route planning, useful for GIS development and spatial data analysis." },
    "enabledByDefault": true,
    "category": "Map",
    "tools": [
        {
            "name": "search_aoi",
            "description": { "en": "Search AOI (Area of Interest) information from Baidu Maps." },
            "parameters": [
                {
                    "name": "keyword",
                    "description": { "en": "Search keyword, e.g. mall name, residential community name, etc." },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "city_name",
                    "description": { "en": "City name, e.g. 'Beijing'. Defaults to nationwide." },
                    "type": "string",
                    "required": false
                }
            ]
        },
        {
            "name": "planRoute",
            "description": { "en": "Smart route planning from current location to a destination, returning driving/walking/transit plans in parallel." },
            "parameters": [
                {
                    "name": "destination",
                    "description": { "en": "Destination name." },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "city_name",
                    "description": { "en": "City name to help resolve the destination (optional)." },
                    "type": "string",
                    "required": false
                }
            ]
        },
    ]
}*/

// Baidu Map API Type Definitions
namespace BaiduMap {
    export interface Point {
        x: string;
        y: string;
    }

    export interface TicketInfo {
        title?: string;
        price?: string;
        marketprice?: string;
        sold_info?: string;
        bookingTimeTag?: string[];
        ticket_type_name?: string;
    }

    export interface RankingInfo {
        ranking?: string;
        rank_s?: string;
        score?: number;
        short_name?: string;
        ranking_type?: string;
    }

    export interface EventNotice {
        title?: string;
        content?: string;
        img_url?: string;
        start_end?: string;
    }

    export interface BangdanHead {
        ranking_show?: RankingInfo[];
    }

    export interface DetailInfo {
        point?: Point;
        guoke_geo?: {
            geo: string;
        };
        tag?: string;
        overall_rating?: string;
        comment_num?: string;
        price?: string;
        shop_hours_simple?: string;
        photo_num?: string;
        indoor_map?: string;
        aoi_src_id?: string;
        navi_update_time?: string;
        official_url?: string;
        is_reservable?: string;
        dk_ticket?: TicketInfo;
        bangdan_head?: BangdanHead;
        event_notice?: EventNotice;
        areaid?: string;
        entrance_price?: string;
        free?: string;
    }

    export interface Ext {
        detail_info?: DetailInfo;
        geo?: string;
    }

    export interface BusinessTimeInfo {
        common?: string;
        festival?: string;
    }

    export interface BusinessTimeData {
        business_time_text?: BusinessTimeInfo;
        common?: BusinessTimeSchedule[];
        festival?: Record<string, BusinessTimeSchedule[]>;
    }

    export interface BusinessTimeSchedule {
        date?: string;
        season?: string;
        special?: string;
        weeks?: Record<string, TimeSlot[]>;
    }

    export interface TimeSlot {
        time?: string;
        type?: string;
    }

    export interface BusinessTime {
        data?: BusinessTimeData[];
    }

    export interface ContentItem {
        uid?: string;
        name?: string;
        alias?: string;
        addr?: string;
        area_name?: string;
        tel?: string;
        cla?: [number, string][];
        ext?: Ext;
        geo?: string;
        geodata?: unknown;
        guoke_geo?: { geo: string };
        geo_type?: number;
        x?: string;
        y?: string;
        point?: Point;
        di_tag?: string;
        std_tag?: string;
        overall_rating?: string;
        business_time?: BusinessTime;
        shop_hours_simple?: string;
        pano?: string | number;
        area_code?: string | number;
        city_id?: string | number;
        [key: string]: unknown;
    }

    export interface ApiResponse {
        content?: ContentItem[];
        current_city?: {
            code?: string | number;
        };
        result?: {
            code?: string | number;
            city_id?: string | number;
        };
        [key: string]: unknown;
    }
}

/**
 * Ticket information interface
 */
interface TicketInfoResult {
    title?: string;
    price?: string;
    market_price?: string;
    sold_info?: string;
    booking_tags: string[];
    ticket_type?: string;
}

/**
 * Rankings interface
 */
interface RankingResult {
    name?: string;
    rank?: string;
    score?: number;
    short_name?: string;
    type?: string;
}

/**
 * Events interface
 */
interface EventResult {
    title?: string;
    content?: string;
    img_url?: string;
    start_end?: string;
}

/**
 * Detailed opening hours interface
 */
interface OpeningHoursDetail {
    common_hours?: string;
    festival_hours?: string;
    detailed_schedule: BaiduMap.BusinessTimeSchedule[];
    festival_schedule: Record<string, BaiduMap.BusinessTimeSchedule[]>;
}

/**
 * AOI (Area of Interest) item structure returned from search.
 */
interface AoiDataItem {
    uid: string;
    name: string;
    address: string;
    area_name?: string;
    phone?: string;
    tags?: string;
    detail_type?: string;
    rating?: number;
    comment_count?: number;
    price?: string;
    ticket_info?: TicketInfoResult;
    opening_hours?: string;
    opening_hours_detail?: OpeningHoursDetail;
    shop_hours_simple?: string;
    photo_count?: number;
    has_street_view?: boolean;
    street_view_info?: { pid: string; heading: number };
    has_indoor_map?: boolean;
    rankings: RankingResult[];
    events: EventResult[];
    type: string;
    has_geo_data: boolean;
    center: {
        lng: number;
        lat: number;
    };
    detail_url: string;
    additional_info: Record<string, unknown>;
    raw_data?: Partial<BaiduMap.ContentItem>;
}

/**
 * Result structure for the `search_aoi` function.
 */
interface SearchAoiResult {
    success: boolean;
    message?: string;
    keyword: string;
    city_name?: string;
    total: number;
    aois: AoiDataItem[];
    boundary?: AoiBoundaryResult;
}

/**
 * Result structure for the `get_aoi_boundary` function.
 */
interface AoiBoundaryResult {
    success: boolean;
    message?: string;
    uid: string;
    name?: string;
    address?: string;
    center?: {
        lng: number;
        lat: number;
    };
    boundary?: { lng: number, lat: number }[];
    point_count?: number;
    raw_data?: Partial<BaiduMap.ContentItem>;
}

/**
 * Location information structure.
 */
interface LocationInfo {
    lat: number;
    lng: number;
    address?: string;
}

/**
 * Route details for a specific transport mode.
 */
interface RouteDetails {
    estimated_distance: string;
    estimated_duration: string;
    transport_mode: "driving" | "walking" | "transit";
    navigation_url: string;
    suggestion: string;
}

/**
 * Destination information structure.
 */
interface DestinationInfo {
    name: string;
    address: string;
    location: LocationInfo;
}

/**
 * Route planning result structure.
 */
interface RouteResult {
    success: boolean;
    message?: string;
    current_location?: LocationInfo;
    destination?: DestinationInfo;
    all_routes?: {
        driving: RouteDetails;
        walking: RouteDetails;
        transit: RouteDetails;
    };
}

/**
 * Test results structure.
 */
interface BaiduMapTestResults {
    aoi_search?: {
        success: boolean;
        total?: number;
        error?: string;
    };
    advanced_feature?: {
        success: boolean;
        uid?: string;
        point_count?: number;
        error?: string;
    };
    route_planning?: {
        success: boolean;
        destination?: string;
        distance?: string;
        duration?: string;
        error?: string;
    };
    route_planning_all_modes?: {
        success: boolean;
        destination?: string;
        routes?: {
            driving: RouteDetails;
            walking: RouteDetails;
            transit: RouteDetails;
        };
        error?: string;
    };
}


const baiduMap = (function () {
    // Common city codes (keys are the Chinese names the Baidu API expects)
    const CITY_CODES = {
        "Beijing": "131",
        "Shanghai": "289",
        "Guangzhou": "257",
        "Shenzhen": "340",
        "Hangzhou": "179",
        "Nanjing": "315",
        "Wuhan": "218",
        "Chengdu": "75",
        "Chongqing": "132",
        "Xi'an": "233",
        "Nationwide": "1" // default
    };

    // Request header configuration
    const HEADERS = {
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8,en-GB;q=0.7,en-US;q=0.6',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Host': 'map.baidu.com',
        'Pragma': 'no-cache',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Sec-Fetch-User': '?1',
        'Upgrade-Insecure-Requests': '1',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36 Edg/136.0.0.0',
        'sec-ch-ua': '"Chromium";v="136", "Microsoft Edge";v="136", "Not.A/Brand";v="99"',
        'sec-ch-ua-mobile': '?0',
        'sec-ch-ua-platform': '"Windows"',
        'Referer': 'https://map.baidu.com/'
    };

    // Log level configuration
    const LOG_LEVELS = {
        NONE: 0,    // no logging at all
        ERROR: 1,   // errors only
        WARN: 2,    // warnings and errors
        INFO: 3,    // info, warnings and errors
        DEBUG: 4,   // debug, info, warnings and errors
        TRACE: 5    // everything, including trace output
    };

    // Default log level
    let currentLogLevel = LOG_LEVELS.INFO;

    /**
     * Set the log level
     */
    function setLogLevel(level: number): void {
        if (level >= LOG_LEVELS.NONE && level <= LOG_LEVELS.TRACE) {
            currentLogLevel = level;
        }
    }

    /**
     * Shared logging helper
     */
    function logger(level: number, message: string, data?: unknown): void {
        if (level > currentLogLevel) return;

        const levelNames = {
            [LOG_LEVELS.ERROR]: '[ERROR]',
            [LOG_LEVELS.WARN]: '[WARN]',
            [LOG_LEVELS.INFO]: '[INFO]',
            [LOG_LEVELS.DEBUG]: '[DEBUG]',
            [LOG_LEVELS.TRACE]: '[TRACE]'
        };

        const levelName = levelNames[level] || '[UNKNOWN]';
        const timestamp = new Date().toISOString();
        const logMessage = `${timestamp} ${levelName} ${message}`;

        console.log(logMessage);
    }

    /**
     * URL-encode the Chinese text
     */
    function encodeURIComponentSafe(str: string): string {
        try {
            return encodeURIComponent(str);
        } catch (e) {
            logger(LOG_LEVELS.ERROR, `Encoding failed:`, e);
            return str;
        }
    }

    /**
     * Issue a GET request with OkHttp
     */
    async function httpGet(url: string): Promise<any> {
        try {
            const client = createHttpClient();
            const response = await client.get(url, HEADERS);

            if (!response.isSuccessful()) {
                throw new Error(`Request failed: ${response.statusCode} ${response.statusMessage}`);
            }

            try {
                const jsonResponse = response.json();
                return jsonResponse;
            } catch (e) {
                logger(LOG_LEVELS.ERROR, `Failed to parse the JSON:`, e);
                return response.content;
            }
        } catch (e) {
            logger(LOG_LEVELS.ERROR, `Network request error:`, e);
            throw e;
        }
    }

    /**
     * Search Baidu Maps AOI information
     * Reference: https://blog.csdn.net/Jacey_cai/article/details/131524758
     */
    async function search_aoi(params: {
        keyword: string;
        city_name?: string;  // city name, e.g. "Beijing"
    }): Promise<SearchAoiResult> {
        try {
            // Parameter handling
            const keyword = params.keyword;
            if (!keyword) {
                throw new Error("The keyword must not be empty");
            }

            // Resolve the city code (improved version)
            let cityCode = "1"; // nationwide by default

            if (params.city_name) {
                    // Look the city code up dynamically
                cityCode = await getCityCode(params.city_name);
                logger(LOG_LEVELS.DEBUG, `Code for city "${params.city_name}":`, cityCode);
            }

            // Build the URL with the search API
            const encodedKeyword = encodeURIComponentSafe(keyword);
            const url = `https://map.baidu.com/?newmap=1&qt=s&da_src=searchBox.button&wd=${encodedKeyword}&c=${cityCode}`;

            logger(LOG_LEVELS.INFO, `Searching AOI: ${keyword}, city: ${params.city_name || 'nationwide'}`);

            // Fire the request
            const result = await httpGet(url) as BaiduMap.ApiResponse;

            // The payload exposes the results directly in the content array
            const dataContent = result?.content || [];

            // Return an empty result when no content structure is present
            if (!dataContent || dataContent.length === 0) {
                logger(LOG_LEVELS.INFO, `The search returned nothing or an unexpected shape`);
                return {
                    success: true,
                    keyword: keyword,
                    city_name: params.city_name,
                    total: 0,
                    aois: [] as AoiDataItem[]
                };
            }

            // Parse every element of the content array
            const potentialAois: AoiDataItem[] = dataContent.map((item: BaiduMap.ContentItem) => {
                // ========== basic information ==========
                const uid = item.uid || "";
                const name = item.name || (item.alias) || "";
                const address = item.addr || "";
                const area_name = item.area_name;
                const phone = item.tel;

                // ========== classification ==========
                let type = "";
                if (item.cla && Array.isArray(item.cla) && item.cla.length > 0) {
                    type = item.cla.map(cla => cla[1]).join(", ");
                }
                const detail_type = item.std_tag;
                const tags = item.di_tag;

                // ========== rating and reviews ==========
                let rating: number | undefined = undefined;
                let comment_count: number | undefined = undefined;

                // Try several places for the rating
                const overallRating = item.overall_rating || item.ext?.detail_info?.overall_rating;
                if (overallRating) {
                    rating = parseFloat(overallRating);
                }

                // Try several places for the review count
                const commentNum = item.ext?.detail_info?.comment_num;
                if (commentNum) {
                    comment_count = parseInt(commentNum, 10);
                }

                // ========== price ==========
                let price: string | undefined = undefined;
                let ticket_info: TicketInfoResult | undefined = undefined;

                // Read the price from detail_info
                if (item.ext?.detail_info?.price) {
                    price = item.ext.detail_info.price;
                }

                // Read the ticket information
                if (item.ext?.detail_info?.dk_ticket) {
                    const ticketData = item.ext.detail_info.dk_ticket;
                    ticket_info = {
                        title: ticketData.title,
                        price: ticketData.price,
                        market_price: ticketData.marketprice,
                        sold_info: ticketData.sold_info,
                        booking_tags: ticketData.bookingTimeTag || [],
                        ticket_type: ticketData.ticket_type_name
                    };
                }

                // ========== opening hours ==========
                let opening_hours: string | undefined = undefined;
                let opening_hours_detail: OpeningHoursDetail | undefined = undefined;

                if (item.business_time?.data?.[0]) {
                    const timeData = item.business_time.data[0];
                    opening_hours = timeData.business_time_text?.common;

                    // Detailed opening hours
                    opening_hours_detail = {
                        common_hours: timeData.business_time_text?.common,
                        festival_hours: timeData.business_time_text?.festival,
                        detailed_schedule: timeData.common || [],
                        festival_schedule: timeData.festival || {}
                    };
                }

                // ========== rankings ==========
                let rankings: RankingResult[] = [];
                if (item.ext?.detail_info?.bangdan_head?.ranking_show) {
                    rankings = item.ext.detail_info.bangdan_head.ranking_show.map((rank: BaiduMap.RankingInfo) => ({
                        name: rank.ranking,
                        rank: rank.rank_s,
                        score: rank.score,
                        short_name: rank.short_name,
                        type: rank.ranking_type
                    }));
                }

                // ========== events ==========
                let events: EventResult[] = [];
                if (item.ext?.detail_info?.event_notice) {
                    events.push({
                        title: item.ext.detail_info.event_notice.title,
                        content: item.ext.detail_info.event_notice.content,
                        img_url: item.ext.detail_info.event_notice.img_url,
                        start_end: item.ext.detail_info.event_notice.start_end
                    });
                }

                // ========== photos and street view ==========
                const shop_hours_simple = item.shop_hours_simple;
                const photo_count = item.ext?.detail_info?.photo_num ? parseInt(item.ext.detail_info.photo_num, 10) : undefined;
                const has_indoor_map = item.ext?.detail_info?.indoor_map === '1';

                let has_street_view = false;
                let street_view_info: { pid: string; heading: number } | undefined = undefined;
                if (typeof item.pano === 'string' && item.pano) {
                    const firstPano = item.pano.split(';')[0];
                    const panoParts = firstPano.split(',');
                    if (panoParts.length >= 2 && panoParts[0]) {
                        has_street_view = true;
                        street_view_info = {
                            pid: panoParts[0],
                            heading: parseInt(panoParts[1] || '0', 10)
                        };
                    }
                }

                // ========== coordinates ==========
                let lng = 0, lat = 0;
                if (item.ext && item.ext.detail_info && item.ext.detail_info.point) {
                    lng = parseFloat(item.ext.detail_info.point.x);
                    lat = parseFloat(item.ext.detail_info.point.y);
                } else if (item.x && item.y) {
                    lng = parseFloat(item.x);
                    lat = parseFloat(item.y);
                } else if (item.point && item.point.x && item.point.y) {
                    lng = parseFloat(item.point.x);
                    lat = parseFloat(item.point.y);
                }

                // ========== geographic data ==========
                const hasGeoData = !!(
                    (item.geo && item.geo.length > 0) ||
                    (item.ext && item.ext.detail_info && item.ext.detail_info.guoke_geo && item.ext.detail_info.guoke_geo.geo) ||
                    item.geo_type == 2
                );

                // ========== other supplementary data ==========
                const additional_info: Record<string, unknown> = {};
                if (item.ext?.detail_info?.aoi_src_id) additional_info['aoi_src_id'] = item.ext.detail_info.aoi_src_id;
                if (item.ext?.detail_info?.navi_update_time) additional_info['navi_update_time'] = item.ext.detail_info.navi_update_time;
                if (item.ext?.detail_info?.official_url) additional_info['official_url'] = item.ext.detail_info.official_url;
                if (item.ext?.detail_info?.is_reservable) additional_info['is_reservable'] = item.ext.detail_info.is_reservable === '1';
                if (item.ext?.detail_info?.areaid) additional_info['area_id'] = item.ext.detail_info.areaid;
                if (item.ext?.detail_info?.entrance_price) additional_info['entrance_price'] = item.ext.detail_info.entrance_price;
                if (item.ext?.detail_info?.free) additional_info['is_free'] = item.ext.detail_info.free;

                // Build the detail URL
                const detailUrl = uid ? `https://map.baidu.com/?qt=ext&uid=${uid}` : "";

                return {
                    uid: uid,
                    name: name,
                    address: address,
                    area_name: area_name,
                    phone: phone,
                    tags: tags,
                    detail_type: detail_type,
                    rating: rating,
                    comment_count: comment_count,
                    price: price,
                    ticket_info: ticket_info,
                    opening_hours: opening_hours,
                    opening_hours_detail: opening_hours_detail,
                    shop_hours_simple: shop_hours_simple,
                    photo_count: photo_count,
                    has_street_view: has_street_view,
                    street_view_info: street_view_info,
                    has_indoor_map: has_indoor_map,
                    rankings: rankings,
                    events: events,
                    type: type,
                    has_geo_data: hasGeoData,
                    center: {
                        lng: lng,
                        lat: lat
                    },
                    detail_url: detailUrl,
                    additional_info: additional_info,
                    // Include the trimmed raw payload in DEBUG mode only
                    ...(currentLogLevel >= LOG_LEVELS.DEBUG ? {
                        raw_data: {
                            uid: item.uid,
                            name: item.name,
                            addr: item.addr,
                            x: item.x,
                            y: item.y,
                            geo_type: item.geo_type
                        }
                    } : {})
                } as AoiDataItem;
            });

            logger(LOG_LEVELS.DEBUG, `Found ${potentialAois.length} AOI results`);

            return {
                success: true,
                keyword: keyword,
                city_name: params.city_name,
                total: potentialAois.length,
                aois: potentialAois
            };
        } catch (error) {
            logger(LOG_LEVELS.ERROR, `[search_aoi] error:`, error);
            logger(LOG_LEVELS.ERROR, `Error stack:`, error.stack);

            return {
                success: false,
                message: `AOI search failed: ${error.message}`,
                keyword: params.keyword,
                city_name: params.city_name,
                total: 0,
                aois: [] as AoiDataItem[]
            };
        }
    }

    /**
     * Get the AOI boundary coordinates
     */
    async function get_aoi_boundary(params: { uid: string }): Promise<AoiBoundaryResult> {
        try {
            const uid = params.uid;
            if (!uid) {
                throw new Error("The AOI UID must not be empty");
            }

            // Build the URL with the Baidu Maps place detail endpoint
            const url = `https://map.baidu.com/?qt=ext&uid=${uid}`;

            logger(LOG_LEVELS.INFO, `Reading the AOI boundary: ${uid}`);

            // Fire the request
            const result = await httpGet(url) as BaiduMap.ApiResponse;

            // Keep the full response for debugging
            logger(LOG_LEVELS.DEBUG, `AOI boundary payload keys:`, Object.keys(result || {}));

            // Check whether the payload carries content
            if (!result || !result.content || (Array.isArray(result.content) && result.content.length === 0)) {
                return {
                    success: false,
                    message: "No AOI boundary data found",
                    uid: uid
                };
            }

            // In the new API content may be an array or an object
            const content = (Array.isArray(result.content) ? result.content[0] : result.content) as BaiduMap.ContentItem;

            if (!content) {
                return {
                    success: false,
                    message: "The AOI content data is empty",
                    uid: uid
                };
            }

            // Try the several shapes the geo data can take
            let geoData: string | ({ x?: string | number; y?: string | number; } | (string | number)[])[] | undefined = content.geo;
            if (!geoData && content.ext && content.ext.geo) {
                geoData = content.ext.geo;
            } else if (!geoData && content.geodata) {
                geoData = content.geodata as string | ({ x?: string | number; y?: string | number; } | (string | number)[])[];
            } else if (!geoData && content.guoke_geo && content.guoke_geo.geo) {
                geoData = content.guoke_geo.geo;
            }

            let boundary: Array<{ lng: number, lat: number }> = [];

            if (typeof geoData === 'string') {
                // Parse the Baidu Maps geo string
                // Format: "4|12957496.191084,4826145.210198;12958713.912140,4828039.128871|1-12957512.1751599,4827980.8872594,..."
                try {
                    const parts = geoData.split('|');
                    if (parts.length >= 3) {
                        // The third segment holds the detailed boundary coordinates
                        const boundaryPart = parts[2];
                        const coordinatePairs = boundaryPart.split(',');

                        // Every two numbers form one coordinate pair
                        for (let i = 0; i < coordinatePairs.length - 1; i += 2) {
                            const lng = parseFloat(coordinatePairs[i]);
                            const lat = parseFloat(coordinatePairs[i + 1]);

                            if (!isNaN(lng) && !isNaN(lat)) {
                                boundary.push({ lng, lat });
                            }
                        }

                        logger(LOG_LEVELS.DEBUG, `Parsed ${boundary.length} boundary points from the geo string`);
                    }
                } catch (e) {
                    logger(LOG_LEVELS.ERROR, `Failed to parse the geo string:`, e);
                }
            } else if (Array.isArray(geoData)) {
                // Try parsing the array form of the boundary
                boundary = geoData.map(point => ({
                    lng: parseFloat(String((Array.isArray(point) ? point[0] : point.x) || 0)),
                    lat: parseFloat(String((Array.isArray(point) ? point[1] : point.y) || 0))
                }));
                logger(LOG_LEVELS.DEBUG, `Parsed ${boundary.length} boundary points`);
            }

            return {
                success: true,
                uid: uid,
                name: content.name || "",
                address: content.addr || "",
                center: {
                    lng: parseFloat(content.x || (content.point && content.point.x) || '0'),
                    lat: parseFloat(content.y || (content.point && content.point.y) || '0')
                },
                boundary: boundary,
                point_count: boundary.length,
                // Include the trimmed raw payload in DEBUG mode only
                ...(currentLogLevel >= LOG_LEVELS.DEBUG ? {
                    raw_data: {
                        uid: content.uid,
                        name: content.name,
                        addr: content.addr,
                        x: content.x,
                        y: content.y,
                        geo_type: content.geo_type
                    }
                } : {})
            };
        } catch (error) {
            logger(LOG_LEVELS.ERROR, `[get_aoi_boundary] error:`, error);
            logger(LOG_LEVELS.ERROR, `Error stack:`, error.stack);

            return {
                success: false,
                message: `Failed to get the AOI boundary: ${error.message}`,
                uid: params.uid
            };
        }
    }

    function wrap(coreFunction: (params: any) => Promise<any>) {
        return async (params: any) => {
            const result = await coreFunction(params);
            complete(result);
            return result;
        };
    }
    /**
     * Format the AOI search result as structured text
     */
    function formatAoiResultAsText(aoiResult: SearchAoiResult): string {
        if (!aoiResult.success) {
            return `AOI search failed: ${aoiResult.message || 'unknown error'}`;
        }

        let output = `=== AOI search results ===\n`;
        output += `Search keyword: ${aoiResult.keyword}\n`;
        output += `Search city: ${aoiResult.city_name || 'Nationwide'}\n`;
        output += `Results found: ${aoiResult.total}\n\n`;

        if (aoiResult.aois && aoiResult.aois.length > 0) {
            aoiResult.aois.forEach((aoi, index) => {
                output += `--- Result ${index + 1} ---\n`;
                output += `Name: ${aoi.name}\n`;
                output += `Type: ${aoi.type || 'unknown'}\n`;
                output += `Address: ${aoi.address}\n`;

                if (aoi.area_name) {
                    output += `District: ${aoi.area_name}\n`;
                }

                if (aoi.phone) {
                    output += `Phone: ${aoi.phone}\n`;
                }

                if (aoi.tags) {
                    output += `Tags: ${aoi.tags}\n`;
                }

                if (aoi.rating !== undefined) {
                    output += `Rating: ${aoi.rating}/5.0`;
                    if (aoi.comment_count !== undefined) {
                        output += ` (${aoi.comment_count} reviews)`;
                    }
                    output += `\n`;
                }

                if (aoi.price) {
                    output += `Price: ${aoi.price}\n`;
                }

                if (aoi.ticket_info) {
                    output += `Tickets:\n`;
                    if (aoi.ticket_info.title) output += `  - Ticket name: ${aoi.ticket_info.title}\n`;
                    if (aoi.ticket_info.price) output += `  - Ticket price: ${aoi.ticket_info.price}\n`;
                    if (aoi.ticket_info.market_price) output += `  - Market price: ${aoi.ticket_info.market_price}\n`;
                    if (aoi.ticket_info.sold_info) output += `  - Sales information: ${aoi.ticket_info.sold_info}\n`;
                }

                if (aoi.opening_hours) {
                    output += `Opening hours: ${aoi.opening_hours}\n`;
                } else if (aoi.shop_hours_simple) {
                    output += `Current status: ${aoi.shop_hours_simple}\n`;
                }

                if (aoi.opening_hours_detail) {
                    const detail = aoi.opening_hours_detail;
                    if (detail.common_hours) {
                        output += `Regular hours: ${detail.common_hours}\n`;
                    }
                    if (detail.festival_hours) {
                        output += `Holiday hours: ${detail.festival_hours}\n`;
                    }
                }

                if (aoi.photo_count) {
                    output += `Photos: ${aoi.photo_count}\n`;
                }

                const features: string[] = [];
                if (aoi.has_street_view) features.push('street view');
                if (aoi.has_indoor_map) features.push('indoor map');
                if (aoi.has_geo_data) features.push('boundary data');
                if (features.length > 0) {
                    output += `Available features: ${features.join(', ')}\n`;
                }

                if (aoi.rankings && aoi.rankings.length > 0) {
                    output += `Rankings:\n`;
                    aoi.rankings.slice(0, 3).forEach(rank => {
                        if (rank.name && rank.rank) {
                            output += `  - ${rank.name}: ${rank.rank}`;
                            if (rank.score) output += ` (rating: ${rank.score})`;
                            output += `\n`;
                        }
                    });
                }

                if (aoi.events && aoi.events.length > 0 && aoi.events[0].title) {
                    output += `Current events:\n`;
                    aoi.events.forEach(event => {
                        if (event.title) {
                            output += `  - ${event.title}`;
                            if (event.start_end) output += ` (${event.start_end})`;
                            output += `\n`;
                            if (event.content) output += `    ${event.content}\n`;
                        }
                    });
                }

                output += `Coordinates: longitude ${aoi.center.lng}, latitude ${aoi.center.lat}\n`;
                output += `Details link: ${aoi.detail_url}\n`;

                if (Object.keys(aoi.additional_info).length > 0) {
                    output += `Other information: `;
                    const info: string[] = [];
                    for (const [key, value] of Object.entries(aoi.additional_info)) {
                        if (key === 'is_free' && value === 2) {
                            info.push('paid attraction');
                        } else if (key === 'is_free' && value === 1) {
                            info.push('free attraction');
                        } else if (key === 'area_id') {
                            info.push(`Area ID: ${value}`);
                        } else {
                            info.push(`${key}: ${value}`);
                        }
                    }
                    output += info.join(', ') + `\n`;
                }

                output += `\n`;
            });

            if (aoiResult.boundary) {
                output += `=== Boundary information ===\n`;
                output += `Boundary points: ${aoiResult.boundary.point_count || 0}\n`;
                if (aoiResult.boundary.center) {
                    output += `Centre: longitude ${aoiResult.boundary.center.lng}, latitude ${aoiResult.boundary.center.lat}\n`;
                }
                output += `\n`;
            }
        }

        return output;
    }

    /**
     * Format the route plan as structured text
     */
    function formatRouteResultAsText(routeResult: RouteResult): string {
        if (!routeResult.success) {
            return `Route planning failed: ${routeResult.message || 'unknown error'}`;
        }

        let output = `=== Route plan ===\n`;

        if (routeResult.current_location) {
            output += `Current location: longitude ${routeResult.current_location.lng}, latitude ${routeResult.current_location.lat}\n`;
            if (routeResult.current_location.address) {
                output += `Current address: ${routeResult.current_location.address}\n`;
            }
        }

        if (routeResult.destination) {
            output += `Destination: ${routeResult.destination.name}\n`;
            output += `Destination address: ${routeResult.destination.address}\n`;
            output += `Destination coordinates: longitude ${routeResult.destination.location.lng}, latitude ${routeResult.destination.location.lat}\n`;
        }

        output += `\n`;

        if (routeResult.all_routes) {
            output += `=== All transport modes ===\n`;

            // Driving route
            if (routeResult.all_routes.driving) {
                const driving = routeResult.all_routes.driving;
                output += `🚗 Driving:\n`;
                output += `  Distance: ${driving.estimated_distance}\n`;
                output += `  Time: ${driving.estimated_duration}\n`;
                output += `  Suggestion: ${driving.suggestion}\n\n`;
            }

            // Walking route
            if (routeResult.all_routes.walking) {
                const walking = routeResult.all_routes.walking;
                output += `🚶 Walking:\n`;
                output += `  Distance: ${walking.estimated_distance}\n`;
                output += `  Time: ${walking.estimated_duration}\n`;
                output += `  Suggestion: ${walking.suggestion}\n\n`;
            }

            // Public transport route
            if (routeResult.all_routes.transit) {
                const transit = routeResult.all_routes.transit;
                output += `🚌 Public transport:\n`;
                output += `  Distance: ${transit.estimated_distance}\n`;
                output += `  Time: ${transit.estimated_duration}\n`;
                output += `  Suggestion: ${transit.suggestion}\n\n`;
            }
        }

        return output;
    }


    /**
     * Test the formatting helpers
     */
    async function main(): Promise<string> {
        let output = "";
        output += "========== Baidu Maps formatter test ==========\n\n";

        try {
            // Test the AOI search formatter
            output += "[1] Testing the AOI search formatter...\n";
            const aoiResult = await search_aoi({
                keyword: "Chang'an University",
                city_name: "Xi'an"
            });
            output += formatAoiResultAsText(aoiResult) + "\n";

            await Tools.System.sleep(1000);

            // Test the route formatter
            output += "[3] Testing the route formatter...\n";
            const routeResult = await planRoute({
                destination: "Chang'an University",
                city_name: "Xi'an"
            });
            output += formatRouteResultAsText(routeResult) + "\n";

            output += "========== Formatter test finished ==========\n";

            logger(LOG_LEVELS.INFO, output);
            return output;
        } catch (error) {
            return `Error while running the tests: ${error.message}`;
        }
    }

    /**
     * Get the current location
     * Uses the system location API to read the current coordinates
     */
    async function getCurrentLocation(): Promise<{ lng: number, lat: number } | undefined> {
        try {
            logger(LOG_LEVELS.INFO, "Reading the current location...");
            const locationResult = await Tools.System.getLocation();

            if (!locationResult) {
                logger(LOG_LEVELS.ERROR, "Failed to get the location:", "unknown error");
                return undefined;
            }

            // Success: return the latitude and longitude
            return {
                lng: locationResult.longitude,
                lat: locationResult.latitude
            };
        } catch (error) {
            logger(LOG_LEVELS.ERROR, "Error getting the location:", error.message);
            return undefined;
        }
    }

    /**
     * Convert Baidu Mercator coordinates to WGS-84 latitude/longitude (approximate)
     * @param mercatorLng Mercator x
     * @param mercatorLat Mercator y
     * @returns {{lng: number, lat: number}} WGS-84 coordinates
     */
    function convertMercatorToLatLng(mercatorLng: number, mercatorLat: number): { lng: number, lat: number } {
        const lng = (mercatorLng / 20037508.34) * 180;
        let lat = (mercatorLat / 20037508.34) * 180;
        lat = (180 / Math.PI) * (2 * Math.atan(Math.exp(lat * Math.PI / 180)) - Math.PI / 2);
        // This ignores the BD-09 to WGS-84 offset, which is fine for eliminating large distance errors
        return { lng: lng, lat: lat };
    }

    /**
     * Smart route planning
     * High-level helper that returns navigation information for the current location and a destination name
     */
    async function planRoute(params: {
        destination: string;    // destination name
        city_name?: string;     // city name, helps resolve the destination
    }): Promise<RouteResult> {
        try {
            // Step 1: read the current location and resolve the destination (shared by all modes)
            const currentLocation = await getCurrentLocation();
            if (!currentLocation) {
                return { success: false, message: "Could not read the current location" };
            }

            const searchResults = await search_aoi({
                keyword: params.destination,
                city_name: params.city_name
            });

            if (!searchResults.success || !searchResults.aois || searchResults.aois.length === 0) {
                return {
                    success: false,
                    message: `Destination not found: ${params.destination}`,
                    current_location: currentLocation
                };
            }

            const destination = searchResults.aois[0];
            const destLocation = destination.center;

            if (!destLocation || !destLocation.lng || !destLocation.lat) {
                return {
                    success: false,
                    message: `The destination coordinates are invalid: ${params.destination}`,
                    current_location: currentLocation
                };
            }

            const destLatLng = convertMercatorToLatLng(destLocation.lng, destLocation.lat);
            logger(LOG_LEVELS.DEBUG, `Mercator coordinates of "${destination.name}":`, destLocation);
            logger(LOG_LEVELS.DEBUG, `Converted latitude/longitude:`, destLatLng);

            const distance = calculateDistance(
                currentLocation.lat,
                currentLocation.lng,
                destLatLng.lat,
                destLatLng.lng
            );

            // Helper that builds the route detail for one transport mode
            const getRouteDetailsForMode = async (mode: "driving" | "walking" | "transit"): Promise<RouteDetails> => {
                let cityCode = "1";
                if (params.city_name) {
                    cityCode = await getCityCode(params.city_name);
                }
                const navUrl = `https://api.map.baidu.com/direction?origin=${currentLocation.lat},${currentLocation.lng}&destination=${destLatLng.lat},${destLatLng.lng}&mode=${mode}&region=${cityCode}&output=html`;

                return {
                    estimated_distance: `${(distance / 1000).toFixed(2)} km`,
                    estimated_duration: estimateDuration(distance, mode),
                    transport_mode: mode,
                    navigation_url: navUrl,
                    suggestion: getSuggestion(distance, mode)
                };
            };

            // Fetch every transport mode concurrently
            logger(LOG_LEVELS.INFO, "Fetching route plans for every mode...");
            const modes: ("driving" | "walking" | "transit")[] = ["driving", "walking", "transit"];
            const allRoutesPromises = modes.map(mode => getRouteDetailsForMode(mode));
            const routesResults = await Promise.all(allRoutesPromises);

            const all_routes = {
                driving: routesResults[0],
                walking: routesResults[1],
                transit: routesResults[2]
            };

            return {
                success: true,
                current_location: currentLocation,
                destination: {
                    name: destination.name,
                    address: destination.address,
                    location: destLatLng
                },
                all_routes: all_routes
            };
        } catch (error) {
            logger(LOG_LEVELS.ERROR, `[planRoute] error:`, error);
            return {
                success: false,
                message: `Route planning failed: ${error.message}`
            };
        }
    }

    // Helper: distance between two points, in metres
    function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
        const R = 6371000; // Earth radius in metres
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLng = (lng2 - lng1) * Math.PI / 180;
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    // Helper: format a duration as readable text
    function formatDuration(minutes: number): string {
        if (minutes < 60) {
            return `about ${Math.ceil(minutes)} min`;
        }
        const hours = Math.floor(minutes / 60);
        const remainingMinutes = Math.ceil(minutes % 60);
        if (remainingMinutes === 0) {
            return `about ${hours} h`;
        }
        return `about ${hours} h${remainingMinutes} min`;
    }

    // Helper: estimate the travel time
    function estimateDuration(distance: number, mode: string): string {
        let minutes = 0;
        const distanceInKm = distance / 1000;

        switch (mode) {
            case "walking":
                // walking is roughly 4 km/h (15 min/km)
                minutes = distanceInKm * 15;
                break;
            case "transit":
                // public transport, estimated per distance band
                if (distanceInKm < 10) { // within a city
                    minutes = distanceInKm * 4; // 15 km/h
                } else if (distanceInKm < 100) {
                    minutes = distanceInKm * 2; // 30 km/h
                } else { // long distance
                    minutes = distanceInKm * 1; // 60 km/h
                }
                break;
            case "driving":
            default:
                // driving, estimated per distance band
                if (distanceInKm < 10) { // city driving
                    minutes = distanceInKm * 2; // 30 km/h
                } else if (distanceInKm < 100) {
                    minutes = distanceInKm * 1.2; // 50 km/h
                } else { // highway
                    minutes = distanceInKm * 0.75; // 80 km/h
                }
                break;
        }
        return formatDuration(minutes);
    }

    // Helper: suggestion based on distance and transport mode
    function getSuggestion(distance: number, mode: string): string {
        if (distance < 500) {
            return "The destination is very close, walking is enough";
        } else if (distance < 2000) {
            return "The distance is moderate: walk or take a short ride";
        } else if (distance < 5000) {
            return "The distance is long: public transport is recommended";
        } else {
            return "The destination is far: drive or use public transport";
        }
    }

    /**
     * Create the HTTP client
     * Network requests are implemented with OkHttp
     */
    function createHttpClient() {
        return OkHttp.newBuilder()
            .connectTimeout(10000)
            .readTimeout(30000)
            .writeTimeout(15000)
            .followRedirects(true)
            .build();
    }

    /**
     * Resolve a city code
     * @param cityName city name, e.g. "Hangzhou", "Nanjing"
     * @returns the city code, or "1" (nationwide) when nothing matches
     */
    async function getCityCode(cityName: string): Promise<string> {
        try {
            logger(LOG_LEVELS.INFO, `Resolving the city code: ${cityName}`);

            // Return straight away when the local table already has it
            if (CITY_CODES[cityName]) {
                logger(LOG_LEVELS.DEBUG, `Found the code for "${cityName}" in the local table:`, CITY_CODES[cityName]);
                return CITY_CODES[cityName];
            }

            // Ask the Baidu Maps API for the city
            const encodedCityName = encodeURIComponentSafe(cityName);
            const url = `https://map.baidu.com/?newmap=1&qt=s&wd=${encodedCityName}&c=1`;

            logger(LOG_LEVELS.INFO, `Requesting the city code:`, url);
            const result = await httpGet(url) as BaiduMap.ApiResponse;

            // Try the several paths the city code can appear at
            let cityCode = "1"; // default

            // Path 1: current_city.code
            if (result && result.current_city && result.current_city.code) {
                cityCode = result.current_city.code.toString();
                logger(LOG_LEVELS.DEBUG, `City code from current_city:`, cityCode);
            }
            // Path 2: content[].area_code or city_id
            else if (result && result.content && Array.isArray(result.content) && result.content.length > 0) {
                for (const item of result.content) {
                    if (item.area_code) {
                        cityCode = item.area_code.toString();
                        logger(LOG_LEVELS.DEBUG, `City code from content[].area_code:`, cityCode);
                        break;
                    } else if (item.city_id) {
                        cityCode = item.city_id.toString();
                        logger(LOG_LEVELS.DEBUG, `City code from content[].city_id:`, cityCode);
                        break;
                    }
                }
            }
            // Path 3: result_code
            else if (result && result.result && result.result.code) {
                cityCode = result.result.code.toString();
                logger(LOG_LEVELS.DEBUG, `City code from result.code:`, cityCode);
            }
            // Path 4: result.city_id
            else if (result && result.result && result.result.city_id) {
                cityCode = result.result.city_id.toString();
                logger(LOG_LEVELS.DEBUG, `City code from result.city_id:`, cityCode);
            }

            // If nothing matched, try the second API endpoint
            if (cityCode === "1") {
                // Use the city search API
                const secondUrl = `https://map.baidu.com/?qt=cur&wd=${encodedCityName}`;
                logger(LOG_LEVELS.DEBUG, `No code yet, trying the second API endpoint:`, secondUrl);

                try {
                    // Add a delay so the requests are not too fast
                    await Tools.System.sleep(500);

                    const secondResult = await httpGet(secondUrl);
                    if (secondResult && secondResult.current_city && secondResult.current_city.code) {
                        cityCode = secondResult.current_city.code.toString();
                        logger(LOG_LEVELS.DEBUG, `City code from the second API:`, cityCode);
                    }
                } catch (e) {
                    logger(LOG_LEVELS.ERROR, `Second API request failed:`, e);
                }
            }

            // Still nothing: fall back to the default
            if (cityCode === "1") {
                logger(LOG_LEVELS.INFO, `No code for "${cityName}", falling back to "1" (nationwide)`);
            } else {
                // Cache the code in CITY_CODES for the rest of this session
                CITY_CODES[cityName] = cityCode;
                logger(LOG_LEVELS.DEBUG, `Cached code ${cityCode} for "${cityName}" in the temporary table`);
            }

            return cityCode;
        } catch (error) {
            logger(LOG_LEVELS.ERROR, `Failed to resolve the city code:`, error);
            return "1"; // on error fall back to nationwide
        }
    }

    return {

        // Formatting helpers
        formatAoiResultAsText: wrap(async (param: any) => formatAoiResultAsText(await search_aoi(param))),
        formatRouteResultAsText: wrap(async (param: any) => formatRouteResultAsText(await planRoute(param))),

        // Test helpers
        main: wrap(main),
    };
})();

// Exported formatting helpers
exports.search_aoi = baiduMap.formatAoiResultAsText;
exports.planRoute = baiduMap.formatRouteResultAsText;

// Exported test helpers
exports.main = baiduMap.main;