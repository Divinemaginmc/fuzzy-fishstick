/* METADATA
{
    "name": "extended_file_tools",

    "display_name": {
        "en": "Extended File Tools"
    },
    "description": {
        "en": "Extended file tools: file_exists / move_file / copy_file / file_info / unzip_files / zip_files / open_file / share_file (removed from default file tools)."
    },
    "category": "File",
    "enabledByDefault": true,
    "tools": [
        {
            "name": "file_exists",
            "description": { "en": "Check if a file or directory exists." },
            "parameters": [
                { "name": "path", "description": { "en": "Target path" }, "type": "string", "required": true },
                { "name": "environment", "description": { "en": "Optional: android/linux" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "move_file",
            "description": { "en": "Move or rename a file/directory." },
            "parameters": [
                { "name": "source", "description": { "en": "Source path" }, "type": "string", "required": true },
                { "name": "destination", "description": { "en": "Destination path" }, "type": "string", "required": true },
                { "name": "environment", "description": { "en": "Optional: android/linux" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "copy_file",
            "description": { "en": "Copy a file/directory (supports cross-environment copy)." },
            "parameters": [
                { "name": "source", "description": { "en": "Source path" }, "type": "string", "required": true },
                { "name": "destination", "description": { "en": "Destination path" }, "type": "string", "required": true },
                { "name": "recursive", "description": { "en": "Optional: recursive (default: false)" }, "type": "boolean", "required": false },
                { "name": "source_environment", "description": { "en": "Optional: source environment android/linux" }, "type": "string", "required": false },
                { "name": "dest_environment", "description": { "en": "Optional: destination environment android/linux" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "file_info",
            "description": { "en": "Get file/directory info." },
            "parameters": [
                { "name": "path", "description": { "en": "Target path" }, "type": "string", "required": true },
                { "name": "environment", "description": { "en": "Optional: android/linux" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "zip_files",
            "description": { "en": "Zip files/directories." },
            "parameters": [
                { "name": "source", "description": { "en": "Source path" }, "type": "string", "required": true },
                { "name": "destination", "description": { "en": "Destination zip path" }, "type": "string", "required": true },
                { "name": "environment", "description": { "en": "Optional: android/linux" }, "type": "string", "required": false },
                { "name": "include_root_directory", "description": { "en": "When zipping a directory, keep the source directory name as the top-level folder, default true" }, "type": "boolean", "required": false }
            ]
        },
        {
            "name": "unzip_files",
            "description": { "en": "Unzip an archive." },
            "parameters": [
                { "name": "source", "description": { "en": "Zip file path" }, "type": "string", "required": true },
                { "name": "destination", "description": { "en": "Destination directory" }, "type": "string", "required": true },
                { "name": "environment", "description": { "en": "Optional: android/linux" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "open_file",
            "description": { "en": "Open a file with system default app." },
            "parameters": [
                { "name": "path", "description": { "en": "File path" }, "type": "string", "required": true },
                { "name": "environment", "description": { "en": "Optional: android/linux" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "share_file",
            "description": { "en": "Share a file with other apps." },
            "parameters": [
                { "name": "path", "description": { "en": "File path" }, "type": "string", "required": true },
                { "name": "title", "description": { "en": "Optional: share title" }, "type": "string", "required": false },
                { "name": "environment", "description": { "en": "Optional: android/linux" }, "type": "string", "required": false }
            ]
        }
    ]
}*/

const ExtendedFileTools = (function () {

    interface ToolResponse {
        success: boolean;
        message: string;
        data?: any;
    }

    type FileEnvironment = 'android' | 'linux';

    async function file_exists(params: { path: string; environment?: FileEnvironment }): Promise<ToolResponse> {
        const result = await Tools.Files.exists(params.path, params.environment);
        return { success: !!result && (result.exists ?? true), message: 'Check finished', data: result };
    }

    async function move_file(params: { source: string; destination: string; environment?: FileEnvironment }): Promise<ToolResponse> {
        const result = await Tools.Files.move(params.source, params.destination, params.environment);
        return { success: !!result, message: 'Move finished', data: result };
    }

    async function copy_file(params: { source: string; destination: string; recursive?: boolean; source_environment?: FileEnvironment; dest_environment?: FileEnvironment }): Promise<ToolResponse> {
        const result = await Tools.Files.copy(params.source, params.destination, params.recursive, params.source_environment, params.dest_environment);
        return { success: !!result, message: 'Copy finished', data: result };
    }

    async function file_info(params: { path: string; environment?: FileEnvironment }): Promise<ToolResponse> {
        const result = await Tools.Files.info(params.path, params.environment);
        return { success: !!result, message: 'Information read', data: result };
    }

    async function zip_files(params: { source: string; destination: string; environment?: FileEnvironment; include_root_directory?: boolean }): Promise<ToolResponse> {
        const result = await Tools.Files.zip(
            params.source,
            params.destination,
            params.environment,
            params.include_root_directory
        );
        return { success: !!result, message: 'Archive created', data: result };
    }

    async function unzip_files(params: { source: string; destination: string; environment?: FileEnvironment }): Promise<ToolResponse> {
        const result = await Tools.Files.unzip(params.source, params.destination, params.environment);
        return { success: !!result, message: 'Archive extracted', data: result };
    }

    async function open_file(params: { path: string; environment?: FileEnvironment }): Promise<ToolResponse> {
        const result = await Tools.Files.open(params.path, params.environment);
        return { success: !!result, message: 'File opened', data: result };
    }

    async function share_file(params: { path: string; title?: string; environment?: FileEnvironment }): Promise<ToolResponse> {
        const result = await Tools.Files.share(params.path, params.title, params.environment);
        return { success: !!result, message: 'File shared', data: result };
    }

    async function wrapToolExecution<P>(func: (params: P) => Promise<ToolResponse>, params: P) {
        try {
            const result = await func(params);
            complete(result);
        } catch (error: any) {
            console.error(`Tool ${func.name} failed unexpectedly`, error);
            complete({
                success: false,
                message: `Unexpected error while running the tool: ${error.message}`,
            });
        }
    }

    async function main() {
        const results: any[] = [];
        results.push({ tool: 'file_exists', result: { success: null, message: 'not tested' } });
        results.push({ tool: 'move_file', result: { success: null, message: 'not tested, it would move or rename files' } });
        results.push({ tool: 'copy_file', result: { success: null, message: 'not tested, it would copy files' } });
        results.push({ tool: 'file_info', result: { success: null, message: 'not tested' } });
        results.push({ tool: 'zip_files', result: { success: null, message: 'not tested, it would write a zip file' } });
        results.push({ tool: 'unzip_files', result: { success: null, message: 'not tested, it would write the extracted files' } });
        results.push({ tool: 'open_file', result: { success: null, message: 'not tested, it would launch a system app' } });
        results.push({ tool: 'share_file', result: { success: null, message: 'not tested, it would open the share sheet' } });

        complete({
            success: true,
            message: 'Extended file tool package loaded; the destructive tests were skipped',
            data: { results }
        });
    }

    return {
        file_exists: (params: { path: string; environment?: FileEnvironment }) => wrapToolExecution(file_exists, params),
        move_file: (params: { source: string; destination: string; environment?: FileEnvironment }) => wrapToolExecution(move_file, params),
        copy_file: (params: { source: string; destination: string; recursive?: boolean; source_environment?: FileEnvironment; dest_environment?: FileEnvironment }) => wrapToolExecution(copy_file, params),
        file_info: (params: { path: string; environment?: FileEnvironment }) => wrapToolExecution(file_info, params),
        zip_files: (params: { source: string; destination: string; environment?: FileEnvironment; include_root_directory?: boolean }) => wrapToolExecution(zip_files, params),
        unzip_files: (params: { source: string; destination: string; environment?: FileEnvironment }) => wrapToolExecution(unzip_files, params),
        open_file: (params: { path: string; environment?: FileEnvironment }) => wrapToolExecution(open_file, params),
        share_file: (params: { path: string; title?: string; environment?: FileEnvironment }) => wrapToolExecution(share_file, params),
        main,
    };
})();

exports.file_exists = ExtendedFileTools.file_exists;
exports.move_file = ExtendedFileTools.move_file;
exports.copy_file = ExtendedFileTools.copy_file;
exports.file_info = ExtendedFileTools.file_info;
exports.zip_files = ExtendedFileTools.zip_files;
exports.unzip_files = ExtendedFileTools.unzip_files;
exports.open_file = ExtendedFileTools.open_file;
exports.share_file = ExtendedFileTools.share_file;
exports.main = ExtendedFileTools.main;
