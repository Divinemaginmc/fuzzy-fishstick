/*
METADATA
{
    "name": "network_test",

    "display_name": {
        "en": "Network Test"
    },
    "category": "Network",
    "description": { "en": "Network testing tools based on OkHttp3. Provides GET/POST/PUT/DELETE requests, timeout settings, redirect control, and interceptor management. Supports multiple data formats for API testing and connectivity diagnostics." },
    "tools": [
        {
            "name": "http_get",
            "description": { "en": "Send an HTTP GET request." },
            "parameters": [
                {
                    "name": "url",
                    "description": { "en": "Request URL." },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "headers",
                    "description": { "en": "Request headers." },
                    "type": "object",
                    "required": false
                }
            ]
        },
        {
            "name": "http_post",
            "description": { "en": "Send an HTTP POST request." },
            "parameters": [
                {
                    "name": "url",
                    "description": { "en": "Request URL." },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "body",
                    "description": { "en": "Request body." },
                    "type": "object",
                    "required": true
                },
                {
                    "name": "headers",
                    "description": { "en": "Request headers." },
                    "type": "object",
                    "required": false
                },
                {
                    "name": "body_type",
                    "description": { "en": "Body type: 'text', 'json', 'form', or 'multipart'." },
                    "type": "string",
                    "required": false
                }
            ]
        },
        {
            "name": "http_put",
            "description": { "en": "Send an HTTP PUT request." },
            "parameters": [
                {
                    "name": "url",
                    "description": { "en": "Request URL." },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "body",
                    "description": { "en": "Request body." },
                    "type": "object",
                    "required": true
                },
                {
                    "name": "headers",
                    "description": { "en": "Request headers." },
                    "type": "object",
                    "required": false
                },
                {
                    "name": "body_type",
                    "description": { "en": "Body type: 'text', 'json', 'form', or 'multipart'." },
                    "type": "string",
                    "required": false
                }
            ]
        },
        {
            "name": "http_delete",
            "description": { "en": "Send an HTTP DELETE request." },
            "parameters": [
                {
                    "name": "url",
                    "description": { "en": "Request URL." },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "headers",
                    "description": { "en": "Request headers." },
                    "type": "object",
                    "required": false
                }
            ]
        },
        {
            "name": "config_client",
            "description": { "en": "Configure the HTTP client." },
            "parameters": [
                {
                    "name": "connect_timeout",
                    "description": { "en": "Connection timeout (milliseconds)." },
                    "type": "number",
                    "required": false
                },
                {
                    "name": "read_timeout",
                    "description": { "en": "Read timeout (milliseconds)." },
                    "type": "number",
                    "required": false
                },
                {
                    "name": "write_timeout",
                    "description": { "en": "Write timeout (milliseconds)." },
                    "type": "number",
                    "required": false
                },
                {
                    "name": "follow_redirects",
                    "description": { "en": "Whether to follow redirects." },
                    "type": "boolean",
                    "required": false
                },
                {
                    "name": "retry_on_failure",
                    "description": { "en": "Whether to retry on connection failure." },
                    "type": "boolean",
                    "required": false
                }
            ]
        },
        {
            "name": "ping_test",
            "description": { "en": "Test network connectivity to a specified URL." },
            "parameters": [
                {
                    "name": "url",
                    "description": { "en": "URL to test." },
                    "type": "string",
                    "required": true
                },
                {
                    "name": "count",
                    "description": { "en": "Number of test attempts." },
                    "type": "number",
                    "required": false
                }
            ]
        },
        {
            "name": "test_all",
            "description": { "en": "Run all network tests." },
            "parameters": []
        }
    ]
}*/

const networkTest = (function () {
    // Default client
    let defaultClient = OkHttp.newClient();

    // Client configuration
    let clientConfig: OkHttpConfig = {
        timeouts: {
            connect: 10000,
            read: 10000,
            write: 10000
        },
        followRedirects: true,
        retryOnConnectionFailure: true,
        interceptors: []
    };

    /**
     * Configure the HTTP client
     * @param params - configuration parameters
     */
    async function config_client(params: {
        connect_timeout?: number,
        read_timeout?: number,
        write_timeout?: number,
        follow_redirects?: boolean,
        retry_on_failure?: boolean
    }): Promise<any> {
        try {
            // Update the configuration
            if (params.connect_timeout !== undefined) {
                clientConfig.timeouts.connect = params.connect_timeout;
            }
            if (params.read_timeout !== undefined) {
                clientConfig.timeouts.read = params.read_timeout;
            }
            if (params.write_timeout !== undefined) {
                clientConfig.timeouts.write = params.write_timeout;
            }
            if (params.follow_redirects !== undefined) {
                clientConfig.followRedirects = params.follow_redirects;
            }
            if (params.retry_on_failure !== undefined) {
                clientConfig.retryOnConnectionFailure = params.retry_on_failure;
            }

            // Create a new client
            const builder = OkHttp.newBuilder()
                .connectTimeout(clientConfig.timeouts.connect)
                .readTimeout(clientConfig.timeouts.read)
                .writeTimeout(clientConfig.timeouts.write)
                .followRedirects(clientConfig.followRedirects)
                .retryOnConnectionFailure(clientConfig.retryOnConnectionFailure);

            // Add the interceptors
            if (clientConfig.interceptors.length > 0) {
                for (const interceptor of clientConfig.interceptors) {
                    builder.addInterceptor(interceptor);
                }
            }

            // Build the client
            defaultClient = builder.build();

            return {
                success: true,
                message: "HTTP client configuration updated",
                config: {
                    ...clientConfig
                }
            };
        } catch (error) {
            throw new Error(`Failed to configure the HTTP client: ${error.message}`);
        }
    }

    /**
     * Send an HTTP GET request
     * @param params - request parameters
     */
    async function http_get(params: { url: string, headers?: Record<string, string> }): Promise<any> {
        try {
            if (!params.url) {
                throw new Error("The URL must not be empty");
            }

            console.log(`Sending the GET request: ${params.url}`);
            console.log(`Headers: ${JSON.stringify(params.headers || {})}`);

            // Prepare the request
            const request = defaultClient.newRequest()
                .url(params.url)
                .method('GET');

            // Add the headers
            if (params.headers) {
                request.headers(params.headers);
            }

            // Run the request
            const response = await request.build().execute();

            // Return the result
            const result = await formatResponse(response);

            // Print the important response details as well
            console.log(`\n🟢 GET request finished: ${params.url}`);
            console.log(`🟢 Status: ${result.status_code} ${result.status_message}`);
            if (result.json) {
                console.log(`🟢 Response data type: ${Array.isArray(result.json) ? 'array' : (typeof result.json === 'object' ? 'object' : typeof result.json)}`);
            }
            console.log(`🟢 Response size: ${result.content_length} bytes\n`);

            return result;
        } catch (error) {
            throw new Error(`GET request failed: ${error.message}`);
        }
    }

    /**
     * Send an HTTP POST request
     * @param params - request parameters
     */
    async function http_post(params: {
        url: string,
        body: any,
        headers?: Record<string, string>,
        body_type?: 'text' | 'json' | 'form' | 'multipart'
    }): Promise<any> {
        try {
            if (!params.url) {
                throw new Error("The URL must not be empty");
            }

            if (params.body === undefined) {
                throw new Error("The request body must not be empty");
            }

            console.log(`Sending the POST request: ${params.url}`);

            // Prepare the request
            const request = defaultClient.newRequest()
                .url(params.url)
                .method('POST');

            // Add the headers
            if (params.headers) {
                request.headers(params.headers);
            }

            // Add the body
            const bodyType = params.body_type || 'json';
            request.body(params.body, bodyType);

            // Run the request
            const response = await request.build().execute();

            // Return the result
            return await formatResponse(response);
        } catch (error) {
            throw new Error(`POST request failed: ${error.message}`);
        }
    }

    /**
     * Send an HTTP PUT request
     * @param params - request parameters
     */
    async function http_put(params: {
        url: string,
        body: any,
        headers?: Record<string, string>,
        body_type?: 'text' | 'json' | 'form' | 'multipart'
    }): Promise<any> {
        try {
            if (!params.url) {
                throw new Error("The URL must not be empty");
            }

            if (params.body === undefined) {
                throw new Error("The request body must not be empty");
            }

            console.log(`Sending the PUT request: ${params.url}`);

            // Prepare the request
            const request = defaultClient.newRequest()
                .url(params.url)
                .method('PUT');

            // Add the headers
            if (params.headers) {
                request.headers(params.headers);
            }

            // Add the body
            const bodyType = params.body_type || 'json';
            request.body(params.body, bodyType);

            // Run the request
            const response = await request.build().execute();

            // Return the result
            return await formatResponse(response);
        } catch (error) {
            throw new Error(`PUT request failed: ${error.message}`);
        }
    }

    /**
     * Send an HTTP DELETE request
     * @param params - request parameters
     */
    async function http_delete(params: { url: string, headers?: Record<string, string> }): Promise<any> {
        try {
            if (!params.url) {
                throw new Error("The URL must not be empty");
            }

            console.log(`Sending the DELETE request: ${params.url}`);

            // Prepare the request
            const request = defaultClient.newRequest()
                .url(params.url)
                .method('DELETE');

            // Add the headers
            if (params.headers) {
                request.headers(params.headers);
            }

            // Run the request
            const response = await request.build().execute();

            // Return the result
            return await formatResponse(response);
        } catch (error) {
            throw new Error(`DELETE request failed: ${error.message}`);
        }
    }

    /**
     * Format the response
     * @param response - the OkHttp response
     */
    async function formatResponse(response: OkHttpResponse): Promise<any> {
        try {
            let responseBody = '';
            let jsonData: any = undefined;

            // Read the response text
            responseBody = response.content;
            console.log(`\n===== Response body starts =====`);
            console.log(`Status: ${response.statusCode} ${response.statusMessage}`);
            console.log(`Content type: ${response.contentType || 'unknown'}`);

            // Print the whole body when it is short enough
            if (responseBody && responseBody.length < 1000) {
                console.log(`Response body:\n${responseBody}`);
            } else if (responseBody) {
                console.log(`Response body (truncated):\n${responseBody.substring(0, 500)}...`);
                console.log(`[full length: ${responseBody.length} chars]`);
            } else {
                console.log(`The response body is empty`);
            }

            // Try to parse the JSON
            if (response.contentType && response.contentType.includes('application/json')) {
                try {
                    jsonData = response.json();
                    if (jsonData) {
                        if (Array.isArray(jsonData)) {
                            console.log(`- array data, length: ${(jsonData as any[]).length}`);
                            if ((jsonData as any[]).length > 0) {
                                console.log(`- first item sample: ${JSON.stringify(jsonData[0]).substring(0, 100)}${JSON.stringify(jsonData[0]).length > 100 ? '...' : ''}`);
                            }
                        } else if (typeof jsonData === 'object') {
                            const keys = Object.keys(jsonData);
                            console.log(`- object data, ${keys.length} fields`);
                            console.log(`- field list: ${keys.slice(0, 5).join(', ')}${keys.length > 5 ? '...' : ''}`);
                            // Print one sample value
                            if (keys.length > 0) {
                                const sampleKey = keys[0];
                                const sampleValue = JSON.stringify(jsonData[sampleKey]);
                                console.log(`- sample "${sampleKey}": ${sampleValue.substring(0, 60)}${sampleValue.length > 60 ? '...' : ''}`);
                            }

                            // Print the whole formatted JSON
                            console.log(`\nFull JSON:`);
                            console.log(JSON.stringify(jsonData, undefined, 2));
                        } else {
                            console.log(`- primitive value: ${JSON.stringify(jsonData).substring(0, 100)}`);
                        }
                    }
                } catch (e) {
                    console.warn("The response is not valid JSON");
                }
            }
            console.log(`===== Response body ends =====\n`);

            return {
                success: response.isSuccessful(),
                status_code: response.statusCode,
                status_message: response.statusMessage,
                headers: response.headers,
                content_type: response.contentType,
                content_length: response.size,
                body: responseBody,
                json: jsonData,
                time_info: {
                    timestamp: new Date().toISOString()
                }
            };
        } catch (error) {
            console.error(`Error while formatting the response: ${error.message}`);
            return {
                success: false,
                error: `Error while formatting the response: ${error.message}`
            };
        }
    }

    /**
     * Test connectivity to a URL
     * @param params - test parameters
     */
    async function ping_test(params: { url: string, count?: number }): Promise<any> {
        try {
            if (!params.url) {
                throw new Error("The URL must not be empty");
            }

            const count = params.count || 3;
            const results: Array<{
                attempt: number;
                success: boolean;
                time_ms: number;
                status?: number;
                error?: string;
            }> = [];
            let totalTime = 0;
            let successCount = 0;
            let failCount = 0;

            console.log(`Starting the ping test: ${params.url}, attempts: ${count}`);

            for (let i = 0; i < count; i++) {
                const startTime = Date.now();
                try {
                    // Send a lightweight HEAD request to test the connection
                    const request = defaultClient.newRequest()
                        .url(params.url)
                        .method('HEAD')
                        .build();

                    const response = await request.execute();
                    const endTime = Date.now();
                    const elapsed = endTime - startTime;

                    totalTime += elapsed;
                    successCount++;

                    results.push({
                        attempt: i + 1,
                        success: true,
                        time_ms: elapsed,
                        status: response.statusCode
                    });

                    console.log(`Ping #${i + 1}: ${elapsed}ms, status: ${response.statusCode}`);

                    // Wait a little before the next request
                    if (i < count - 1) {
                        await sleep(500);
                    }
                } catch (error) {
                    const endTime = Date.now();
                    const elapsed = endTime - startTime;
                    failCount++;

                    results.push({
                        attempt: i + 1,
                        success: false,
                        time_ms: elapsed,
                        error: error.message
                    });

                    console.log(`Ping #${i + 1}: failed, error: ${error.message}`);

                    // Wait a little before the next request
                    if (i < count - 1) {
                        await sleep(500);
                    }
                }
            }

            const avgTime = successCount > 0 ? totalTime / successCount : 0;

            return {
                url: params.url,
                success: successCount > 0,
                summary: {
                    total_count: count,
                    success_count: successCount,
                    fail_count: failCount,
                    success_rate: `${(successCount / count * 100).toFixed(1)}%`,
                    average_time: `${avgTime.toFixed(2)}ms`
                },
                detail_results: results
            };
        } catch (error) {
            throw new Error(`Ping test failed: ${error.message}`);
        }
    }

    /**
     * Wait for the given number of milliseconds
     * @param ms how many milliseconds to wait
     */
    async function sleep(ms: number | string): Promise<void> {
        const sleepTime = Number(ms);
        if (isNaN(sleepTime)) {
            throw new Error("Invalid wait duration");
        }
        return new Promise(resolve => setTimeout(resolve, sleepTime));
    }

    /**
     * Test every network feature
     */
    async function test_all(): Promise<any> {
        try {
            console.log("Starting the network feature test...");

            const results: {
                config?: any;
                ping?: any;
                get?: any;
                post?: any;
                put?: any;
                delete?: any;
            } = {};

            // 1. Test the client configuration
            console.log("Testing the client configuration...");
            try {
                const configResult = await config_client({
                    connect_timeout: 8000,
                    read_timeout: 8000,
                    write_timeout: 8000,
                    follow_redirects: true,
                    retry_on_failure: true
                });
                results.config = configResult;
                console.log("✓ Client configured");
            } catch (error) {
                results.config = { error: `Failed to configure the client: ${error.message}` };
                console.log("✗ Client configuration failed");
            }

            // 2. Test connectivity
            console.log("Testing network connectivity...");
            try {
                const pingResult = await ping_test({
                    url: "https://httpbin.org",
                    count: 2
                });
                results.ping = pingResult;
                console.log("✓ Ping test passed");
            } catch (error) {
                results.ping = { error: `Ping test failed: ${error.message}` };
                console.log("✗ Ping test failed");
            }

            // 3. Test the GET request
            console.log("Testing the GET request...");
            try {
                const getResult = await http_get({
                    url: "https://httpbin.org/get",
                    headers: {
                        "User-Agent": "OkHttp-Network-Tester/1.0"
                    }
                });
                results.get = getResult;
                console.log("✓ GET request passed");

                // Show a little more about the GET response
                console.log("\n====== GET response summary ======");
                console.log(`Status: ${getResult.status_code} ${getResult.status_message}`);

                // Show a few key fields when the response is JSON
                if (getResult.json) {
                    console.log("GET response preview:");

                    // httpbin.org/get echoes the request back
                    if (getResult.json.headers) {
                        console.log("- request headers sent:");
                        Object.keys(getResult.json.headers).forEach(key => {
                            console.log(`  ${key}: ${getResult.json.headers[key]}`);
                        });
                    }

                    if (getResult.json.url) {
                        console.log(`- request URL: ${getResult.json.url}`);
                    }

                    if (getResult.json.origin) {
                        console.log(`- origin IP: ${getResult.json.origin}`);
                    }
                }
                console.log("===============================\n");
            } catch (error) {
                results.get = { error: `GET request failed: ${error.message}` };
                console.log("✗ GET request failed");
            }

            // 4. Test the POST request
            console.log("Testing the POST request...");
            try {
                const postResult = await http_post({
                    url: "https://httpbin.org/post",
                    body: {
                        name: "OkHttp network test",
                        timestamp: new Date().toISOString()
                    },
                    headers: {
                        "Content-Type": "application/json",
                        "User-Agent": "OkHttp-Network-Tester/1.0"
                    }
                });
                results.post = postResult;
                console.log("✓ POST request passed");
            } catch (error) {
                results.post = { error: `POST request failed: ${error.message}` };
                console.log("✗ POST request failed");
            }

            // 5. Test the PUT request
            console.log("Testing the PUT request...");
            try {
                const putResult = await http_put({
                    url: "https://httpbin.org/put",
                    body: {
                        name: "OkHttp network test",
                        timestamp: new Date().toISOString(),
                        action: "update"
                    },
                    headers: {
                        "Content-Type": "application/json",
                        "User-Agent": "OkHttp-Network-Tester/1.0"
                    }
                });
                results.put = putResult;
                console.log("✓ PUT request passed");
            } catch (error) {
                results.put = { error: `PUT request failed: ${error.message}` };
                console.log("✗ PUT request failed");
            }

            // 6. Test the DELETE request
            console.log("Testing the DELETE request...");
            try {
                const deleteResult = await http_delete({
                    url: "https://httpbin.org/delete",
                    headers: {
                        "User-Agent": "OkHttp-Network-Tester/1.0"
                    }
                });
                results.delete = deleteResult;
                console.log("✓ DELETE request passed");
            } catch (error) {
                results.delete = { error: `DELETE request failed: ${error.message}` };
                console.log("✗ DELETE request failed");
            }

            // Return every test result
            return {
                message: "Network feature test finished",
                test_results: results,
                timestamp: new Date().toISOString(),
                summary: "Exercised the network features, including configuration, ping and HTTP requests. Check the per-feature test results."
            };
        } catch (error) {
            return {
                success: false,
                message: `Error while running the tests: ${error.message}`
            };
        }
    }

    /**
     * Wrapper that normalises the return value of every network_test function
     * @param func the original function
     * @param params the function parameters
     * @param successMessage message used on success
     * @param failMessage message used on failure
     * @param additionalInfo optional extra information
     */
    async function network_wrap<T>(
        func: (params: any) => Promise<any>,
        params: any,
        successMessage: string,
        failMessage: string,
        additionalInfo: string = ""
    ): Promise<void> {
        try {
            console.log(`Running function: ${func.name || 'anonymous'}`);
            console.log(`Parameters:`, JSON.stringify(params, undefined, 2));

            // Run the original function
            const result = await func(params);

            console.log(`Function ${func.name || 'anonymous'} result:`, JSON.stringify(result, undefined, 2));

            // Nothing left to do when the original function already called complete
            if (result === undefined) return;

            // Branch on the result type
            if (typeof result === "boolean") {
                // boolean result
                complete({
                    success: result,
                    message: result ? successMessage : failMessage,
                    additionalInfo: additionalInfo
                });
            } else {
                // data result
                complete({
                    success: true,
                    message: successMessage,
                    additionalInfo: additionalInfo,
                    data: result
                });
            }
        } catch (error) {
            // Log the failure in detail
            console.error(`Function ${func.name || 'anonymous'} failed!`);
            console.error(`Error message: ${error.message}`);
            console.error(`Error stack: ${error.stack}`);

            // Handle the failure
            complete({
                success: false,
                message: `${failMessage}: ${error.message}`,
                additionalInfo: additionalInfo,
                error_stack: error.stack
            });
        }
    }

    return {
        config_client: async (params) => await network_wrap(
            config_client,
            params,
            "HTTP client configured",
            "Failed to configure the HTTP client"
        ),
        http_get: async (params) => await network_wrap(
            http_get,
            params,
            "GET request succeeded",
            "GET request failed"
        ),
        http_post: async (params) => await network_wrap(
            http_post,
            params,
            "POST request succeeded",
            "POST request failed"
        ),
        http_put: async (params) => await network_wrap(
            http_put,
            params,
            "PUT request succeeded",
            "PUT request failed"
        ),
        http_delete: async (params) => await network_wrap(
            http_delete,
            params,
            "DELETE request succeeded",
            "DELETE request failed"
        ),
        ping_test: async (params) => await network_wrap(
            ping_test,
            params,
            "Connectivity test succeeded",
            "Connectivity test failed"
        ),
        test_all: async () => await network_wrap(
            test_all,
            {},
            "Network feature test finished",
            "Network feature test failed"
        )
    };
})();

// Export every function
exports.config_client = networkTest.config_client;
exports.http_get = networkTest.http_get;
exports.http_post = networkTest.http_post;
exports.http_put = networkTest.http_put;
exports.http_delete = networkTest.http_delete;
exports.ping_test = networkTest.ping_test;
exports.test_all = networkTest.test_all;
exports.main = networkTest.test_all; 