/* METADATA
{
  name: code_reader

  display_name: {
    en: "Code Reader"
  }
  description: { en: "Provide code searching and extraction utilities." },
  enabledByDefault: true
  
  category: "File"
  tools: [
    {
      name: search_code_in_folder
      description: { en: "Search for matching code in a folder." }
      parameters: [
        {
          name: folder_path
          description: { en: "Folder path to search." }
          type: string
          required: true
        },
        {
          name: pattern
          description: { en: "Pattern to search for (string or regular expression)." }
          type: string
          required: true
        },
        {
          name: file_extensions
          description: { en: "File extension list to include (e.g. \".ts,.js\")." }
          type: string
          required: false
        },
        {
          name: recursive
          description: { en: "Whether to search subfolders recursively (true/false)." }
          type: string
          required: false
        }
      ]
    },
    {
      name: extract_functions
      description: { en: "Extract all function definitions from a folder." }
      parameters: [
        {
          name: folder_path
          description: { en: "Folder path to search." }
          type: string
          required: true
        },
        {
          name: function_name_pattern
          description: { en: "Function name matching pattern (optional)." }
          type: string
          required: false
        },
        {
          name: file_extensions
          description: { en: "File extension list to include (e.g. \".ts,.js\")." }
          type: string
          required: false
        },
        {
          name: recursive
          description: { en: "Whether to search subfolders recursively (true/false)." }
          type: string
          required: false
        }
      ]
    },
    {
      name: extract_function_block
      description: { en: "Extract the code block for a specific function." }
      parameters: [
        {
          name: file_path
          description: { en: "File path to read." }
          type: string
          required: true
        },
        {
          name: function_name
          description: { en: "Function name to extract." }
          type: string
          required: true
        },
        {
          name: include_line_numbers
          description: { en: "Whether to include line numbers in the result (true/false)." }
          type: string
          required: false
        }
      ]
    },
    {
      name: find_code_blocks
      description: { en: "Find code blocks in a file." }
      parameters: [
        {
          name: file_path
          description: { en: "File path to read." }
          type: string
          required: true
        },
        {
          name: block_pattern
          description: { en: "Code block matching pattern (e.g., class definition, interface, etc.)." }
          type: string
          required: true
        },
        {
          name: include_line_numbers
          description: { en: "Whether to include line numbers in the result (true/false)." }
          type: string
          required: false
        }
      ]
    },
    {
      name: read_regex_matches
      description: { en: "Read content in a file that matches a regular expression." }
      parameters: [
        {
          name: file_path
          description: { en: "File path to read." }
          type: string
          required: true
        },
        {
          name: regex
          description: { en: "Regular expression string." }
          type: string
          required: true
        },
        {
          name: include_line_numbers
          description: { en: "Whether to include line numbers in the result (true/false)." }
          type: string
          required: false
        }
      ]
    }
  ]
}*/

/**
 * Writer module - code extraction and analysis helpers
 */
const writer = (function () {

    /**
     * Convert the incoming parameters to the declared data types
     * @param params the incoming parameters
     * @param paramTypes the parameter type declarations
     * @returns the converted parameters
     */
    function convertParamTypes(params: Record<string, any>, paramTypes: Record<string, string>): Record<string, any> {
        if (!params || !paramTypes) return params;

        const result: Record<string, any> = {};

        for (const key in params) {
            if (params[key] === undefined || params[key] === undefined) {
                result[key] = params[key];
                continue;
            }

            const expectedType = paramTypes[key];
            if (!expectedType) {
                // Keep the value as-is when no type is declared
                result[key] = params[key];
                continue;
            }

            // Read the parameter value
            const value = params[key];

            try {
                switch (expectedType.toLowerCase()) {
                    case 'number':
                        // Convert the string to a number
                        if (typeof value === 'string') {
                            if (value.includes('.')) {
                                result[key] = parseFloat(value);
                            } else {
                                result[key] = parseInt(value, 10);
                            }

                            // Check that the result is a valid number
                            if (isNaN(result[key])) {
                                throw new Error(`Parameter ${key} cannot be converted to a number: ${value}`);
                            }
                        } else {
                            result[key] = value;
                        }
                        break;

                    case 'boolean':
                        // Convert the string to a boolean
                        if (typeof value === 'string') {
                            const lowerValue = value.toLowerCase();
                            if (lowerValue === 'true' || lowerValue === '1' || lowerValue === 'yes') {
                                result[key] = true;
                            } else if (lowerValue === 'false' || lowerValue === '0' || lowerValue === 'no') {
                                result[key] = false;
                            } else {
                                throw new Error(`Parameter ${key} cannot be converted to a boolean: ${value}`);
                            }
                        } else {
                            result[key] = value;
                        }
                        break;

                    case 'array':
                        // Convert the string to an array
                        if (typeof value === 'string') {
                            try {
                                result[key] = JSON.parse(value);
                                if (!Array.isArray(result[key])) {
                                    throw new Error('The parsed result is not an array');
                                }
                            } catch (e) {
                                throw new Error(`Parameter ${key} cannot be converted to an array: ${value}`);
                            }
                        } else {
                            result[key] = value;
                        }
                        break;

                    case 'object':
                        // Convert the string to an object
                        if (typeof value === 'string') {
                            try {
                                result[key] = JSON.parse(value);
                                if (Array.isArray(result[key]) || typeof result[key] !== 'object') {
                                    throw new Error('The parsed result is not an object');
                                }
                            } catch (e) {
                                throw new Error(`Parameter ${key} cannot be converted to an object: ${value}`);
                            }
                        } else {
                            result[key] = value;
                        }
                        break;

                    default:
                        // Other or undeclared types keep the original value
                        result[key] = value;
                }
            } catch (error) {
                console.error(`Parameter type conversion error: ${error.message}`);
                // Keep the original value when the conversion fails
                result[key] = value;
            }
        }

        return result;
    }

    /**
     * Wrapper that normalises the return value of every Writer function
     * @param func the original function
     * @param params the function parameters
     * @param successMessage message used on success
     * @param failMessage message used on failure
     */
    async function writer_wrap<T>(
        func: (params: any) => Promise<any>,
        params: any,
        successMessage: string,
        failMessage: string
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
                    message: result ? successMessage : failMessage
                });
            } else {
                // data result
                complete({
                    success: true,
                    message: successMessage,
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
                error_stack: error.stack
            });
        }
    }

    /**
     * Recursively read every file in a directory
     * @param dir the directory path
     * @param fileList the accumulator for the file list
     * @param extensions the allowed file extensions
     * @returns the list of file paths
     */
    async function readFilesRecursively(dir: string, fileList: string[] = [], extensions?: string[]): Promise<string[]> {
        try {
            // Tools.Files.list replaces fs.readdirSync
            const listResult = await Tools.Files.list(dir);
            const entries = listResult.entries || [];

            // Walk the directory entries
            for (const entry of entries) {
                const filePath = `${dir}/${entry.name}`;

                if (entry.isDirectory) {
                    // Recurse into subdirectories
                    await readFilesRecursively(filePath, fileList, extensions);
                } else {
                    // Filter by file extension
                    if (!extensions || extensions.length === 0 ||
                        extensions.some(ext => entry.name.toLowerCase().endsWith(ext.toLowerCase()))) {
                        fileList.push(filePath);
                    }
                }
            }
        } catch (error) {
            console.error(`Failed to read the directory: ${error.message}`);
        }

        return fileList;
    }

    /**
     * Search a folder for matching code
     * @param params the search parameters
     * @returns the search results
     */
    async function search_code_in_folder(params: any): Promise<any> {
        const paramTypes = {
            recursive: 'boolean',
        };

        params = convertParamTypes(params, paramTypes);

        const {
            folder_path,
            pattern,
            file_extensions = '.js,.ts,.jsx,.tsx,.java,.cs,.py',
            recursive = true
        } = params;

        // Validate the required parameters
        if (!folder_path) {
            throw new Error('The folder path must not be empty');
        }
        if (!pattern) {
            throw new Error('The search pattern must not be empty');
        }

        try {
            const patternRegex = new RegExp(pattern, 'gm');
            const extensions = file_extensions.split(',');
            let files: string[];

            // The recursive flag decides whether subfolders are searched
            if (recursive) {
                files = await readFilesRecursively(folder_path, [], extensions);
            } else {
                // Tools.Files.list replaces fs.readdirSync
                const listResult = await Tools.Files.list(folder_path);
                const entries = listResult.entries || [];

                files = entries
                    .filter(entry =>
                        !entry.isDirectory &&
                        extensions.some(ext => entry.name.toLowerCase().endsWith(ext.toLowerCase()))
                    )
                    .map(entry => `${folder_path}/${entry.name}`);
            }

            // Search results
            const results: any[] = [];

            for (const file of files) {
                try {
                    // Tools.Files.read replaces fs.readFileSync
                    const fileResult = await Tools.Files.read(file);
                    const content = fileResult.content || '';
                    const matches: any[] = [];
                    let match;

                    // Find every match with the regular expression
                    patternRegex.lastIndex = 0; // reset the regex index
                    while ((match = patternRegex.exec(content)) !== undefined) {
                        const lineNumber = content.substring(0, match.index).split('\n').length;
                        const lineContent = content.split('\n')[lineNumber - 1];

                        matches.push({
                            match: match[0],
                            line: lineNumber,
                            content: lineContent
                        });
                    }

                    if (matches.length > 0) {
                        results.push({
                            file: file,
                            matches: matches
                        });
                    }
                } catch (error) {
                    console.error(`Error while processing ${file}: ${error.message}`);
                }
            }

            return results;
        } catch (error) {
            throw new Error(`Error while searching the code: ${error.message}`);
        }
    }

    /**
     * Extract every function definition from a folder
     * @param params the extraction parameters
     * @returns the extraction result
     */
    async function extract_functions(params: any): Promise<any> {
        const paramTypes = {
            recursive: 'boolean',
        };

        params = convertParamTypes(params, paramTypes);

        const {
            folder_path,
            function_name_pattern = '.*',
            file_extensions = '.js,.ts,.jsx,.tsx',
            recursive = true
        } = params;

        // Validate the required parameters
        if (!folder_path) {
            throw new Error('The folder path must not be empty');
        }

        try {
            // Regex patterns for function definitions
            // Matches function declarations, function expressions, arrow functions and class methods
            const functionPatterns = [
                // function declaration: function name() {}
                `function\\s+(${function_name_pattern})\\s*\\([^)]*\\)\\s*\\{`,
                // function expression: const name = function() {}
                `(?:const|let|var)\\s+(${function_name_pattern})\\s*=\\s*function\\s*\\([^)]*\\)\\s*\\{`,
                // arrow function: const name = () => {}
                `(?:const|let|var)\\s+(${function_name_pattern})\\s*=\\s*\\([^)]*\\)\\s*=>\\s*\\{`,
                // class method: name() {}
                `(?:async\\s+)?(${function_name_pattern})\\s*\\([^)]*\\)\\s*\\{`
            ];

            // Combine every pattern
            const combinedPattern = functionPatterns.join('|');

            // Reuse the generic code search to find every function
            return await search_code_in_folder({
                folder_path,
                pattern: combinedPattern,
                file_extensions,
                recursive
            });

        } catch (error) {
            throw new Error(`Error while extracting the functions: ${error.message}`);
        }
    }

    /**
     * Extract the code block of one function
     * @param params the extraction parameters
     * @returns the extraction result
     */
    async function extract_function_block(params: any): Promise<any> {
        const paramTypes = {
            include_line_numbers: 'boolean',
        };

        params = convertParamTypes(params, paramTypes);

        const {
            file_path,
            function_name,
            include_line_numbers = false
        } = params;

        // Validate the required parameters
        if (!file_path) {
            throw new Error('The file path must not be empty');
        }
        if (!function_name) {
            throw new Error('The function name must not be empty');
        }

        try {
            // Tools.Files.read replaces fs.readFileSync
            const fileResult = await Tools.Files.read(file_path);
            const content = fileResult.content || '';
            const lines = content.split('\n');

            // Regex patterns for function definitions
            const functionPatterns = [
                // function declaration: function name() {}
                `function\\s+${function_name}\\s*\\([^)]*\\)\\s*\\{`,
                // function expression: const name = function() {}
                `(?:const|let|var)\\s+${function_name}\\s*=\\s*function\\s*\\([^)]*\\)\\s*\\{`,
                // arrow function: const name = () => {}
                `(?:const|let|var)\\s+${function_name}\\s*=\\s*\\([^)]*\\)\\s*=>\\s*\\{`,
                // class method: name() {}
                `(?:async\\s+)?${function_name}\\s*\\([^)]*\\)\\s*\\{`
            ];

            // Combine every pattern
            const combinedPattern = functionPatterns.join('|');
            const functionRegex = new RegExp(combinedPattern);

            // Find the definition line
            let startLine = -1;
            for (let i = 0; i < lines.length; i++) {
                if (functionRegex.test(lines[i])) {
                    startLine = i;
                    break;
                }
            }

            if (startLine === -1) {
                return { error: `Function not found: ${function_name}` };
            }

            // Track brace balance to find where the function ends
            let bracesCount = 0;
            let endLine = startLine;

            // Count the braces on the definition line
            const openingBraces = (lines[startLine].match(/{/g) || []).length;
            const closingBraces = (lines[startLine].match(/}/g) || []).length;
            bracesCount = openingBraces - closingBraces;

            // Keep scanning for the matching closing brace
            for (let i = startLine + 1; i < lines.length; i++) {
                const openBraces = (lines[i].match(/{/g) || []).length;
                const closeBraces = (lines[i].match(/}/g) || []).length;

                bracesCount += openBraces;
                bracesCount -= closeBraces;

                // A zero brace count marks the end of the function
                if (bracesCount === 0) {
                    endLine = i;
                    break;
                }
            }

            // Extract the function body
            const functionBlock = lines.slice(startLine, endLine + 1).join('\n');

            const result: any = {
                function_name,
                code: functionBlock,
            };

            if (include_line_numbers) {
                result.start_line = startLine + 1; // convert to a 1-based index
                result.end_line = endLine + 1;
            }

            return result;

        } catch (error) {
            throw new Error(`Error while extracting the function block: ${error.message}`);
        }
    }

    /**
     * Find code blocks inside a file
     * @param params the search parameters
     * @returns the search result
     */
    async function find_code_blocks(params: any): Promise<any> {
        const paramTypes = {
            include_line_numbers: 'boolean',
        };

        params = convertParamTypes(params, paramTypes);

        const {
            file_path,
            block_pattern,
            include_line_numbers = false
        } = params;

        // Validate the required parameters
        if (!file_path) {
            throw new Error('The file path must not be empty');
        }
        if (!block_pattern) {
            throw new Error('The code block pattern must not be empty');
        }

        try {
            // Tools.Files.read replaces fs.readFileSync
            const fileResult = await Tools.Files.read(file_path);
            const content = fileResult.content || '';
            const blockRegex = new RegExp(block_pattern, 'gm');

            const matches: any[] = [];
            let match;

            // Find every match with the regular expression
            while ((match = blockRegex.exec(content)) !== undefined) {
                const matchText = match[0];
                const startIndex = match.index;

                // Locate the start and end of the code block
                const lines = content.substring(0, startIndex).split('\n');
                const startLine = lines.length;

                let endIndex = startIndex + matchText.length;
                let bracesCount = 0;

                // On a block opener, find the matching closer
                if (matchText.includes('{')) {
                    // Count the initial opening braces
                    const initialOpenBraces = (matchText.match(/{/g) || []).length;
                    const initialCloseBraces = (matchText.match(/}/g) || []).length;
                    bracesCount = initialOpenBraces - initialCloseBraces;

                    // Keep scanning while the braces are unbalanced
                    if (bracesCount > 0) {
                        const remainingContent = content.substring(endIndex);
                        let currentPos = 0;

                        // Scan character by character, tracking nesting
                        for (let i = 0; i < remainingContent.length; i++) {
                            const char = remainingContent[i];

                            if (char === '{') {
                                bracesCount++;
                            } else if (char === '}') {
                                bracesCount--;

                                // Matching closing brace found
                                if (bracesCount === 0) {
                                    currentPos = i + 1; // +1 to include the closing brace
                                    break;
                                }
                            }
                        }

                        // Update the end of the block
                        endIndex += currentPos;
                    }
                }

                // Extract the whole code block
                const codeBlock = content.substring(startIndex, endIndex);

                // Work out the end line number
                const blockLines = codeBlock.split('\n');
                const endLine = startLine + blockLines.length - 1;

                const result: any = {
                    block: codeBlock,
                };

                if (include_line_numbers) {
                    result.start_line = startLine;
                    result.end_line = endLine;
                }

                matches.push(result);
            }

            return {
                file: file_path,
                blocks: matches
            };

        } catch (error) {
            throw new Error(`Error while searching for code blocks: ${error.message}`);
        }
    }

    /**
     * Read the parts of a file that match a regular expression
     * @param params the read parameters
     * @returns the read result
     */
    async function read_regex_matches(params: any): Promise<any> {
        const paramTypes = {
            include_line_numbers: 'boolean',
        };

        params = convertParamTypes(params, paramTypes);

        const {
            file_path,
            regex,
            include_line_numbers = false
        } = params;

        // Validate the required parameters
        if (!file_path) {
            throw new Error('The file path must not be empty');
        }
        if (!regex) {
            throw new Error('The regular expression must not be empty');
        }

        try {
            // Tools.Files.read replaces fs.readFileSync
            const fileResult = await Tools.Files.read(file_path);
            const content = fileResult.content || '';
            const lines = content.split('\n');
            const pattern = new RegExp(regex, 'gm');

            const matches: any[] = [];
            let match;

            // Find every match with the regular expression
            while ((match = pattern.exec(content)) !== undefined) {
                const lineNumber = content.substring(0, match.index).split('\n').length;
                const lineContent = content.split('\n')[lineNumber - 1];

                const result: any = {
                    match: match[0],
                    content: lineContent,
                };

                if (include_line_numbers) {
                    result.line = lineNumber;
                }

                // Include the capture groups
                if (match.length > 1) {
                    result.groups = match.slice(1);
                }

                matches.push(result);
            }

            return {
                file: file_path,
                matches: matches
            };

        } catch (error) {
            throw new Error(`Error while matching the regular expression: ${error.message}`);
        }
    }

    // Public methods of the module
    return {
        search_code_in_folder: (params: any) => writer_wrap(search_code_in_folder, params, 'Code search finished', 'Code search failed'),
        extract_functions: (params: any) => writer_wrap(extract_functions, params, 'Function extraction finished', 'Function extraction failed'),
        extract_function_block: (params: any) => writer_wrap(extract_function_block, params, 'Function block extraction finished', 'Function block extraction failed'),
        find_code_blocks: (params: any) => writer_wrap(find_code_blocks, params, 'Code block search finished', 'Code block search failed'),
        read_regex_matches: (params: any) => writer_wrap(read_regex_matches, params, 'Regex matching finished', 'Regex matching failed')
    };
})();

// Export every function
exports.search_code_in_folder = writer.search_code_in_folder;
exports.extract_functions = writer.extract_functions;
exports.extract_function_block = writer.extract_function_block;
exports.find_code_blocks = writer.find_code_blocks;
exports.read_regex_matches = writer.read_regex_matches;
