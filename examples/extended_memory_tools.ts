/* METADATA
{
    "name": "extended_memory_tools",

    "display_name": {
        "en": "Extended Memory Tools"
    },
    "description": {
        "en": "Extended memory tools: create/update/delete/query/link memories and update user preferences (default tools only keep query/get/query_links)."
    },
    "category": "Memory",
    "enabledByDefault": true,
    "tools": [
        {
            "name": "create_memory",
            "description": { "en": "Create a new memory node." },
            "parameters": [
                { "name": "title", "description": { "en": "Memory title" }, "type": "string", "required": true },
                { "name": "content", "description": { "en": "Memory content" }, "type": "string", "required": true },
                { "name": "content_type", "description": { "en": "Optional: content type (default: text/plain)" }, "type": "string", "required": false },
                { "name": "source", "description": { "en": "Optional: source (default: ai_created)" }, "type": "string", "required": false },
                { "name": "folder_path", "description": { "en": "Optional: folder path (default: empty)" }, "type": "string", "required": false },
                { "name": "tags", "description": { "en": "Optional: tags (comma-separated string)" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "update_memory",
            "description": { "en": "Update an existing memory node by title." },
            "parameters": [
                { "name": "old_title", "description": { "en": "Old title (to locate the memory)" }, "type": "string", "required": true },
                { "name": "new_title", "description": { "en": "Optional: new title (rename)" }, "type": "string", "required": false },
                { "name": "content", "description": { "en": "Optional: new content" }, "type": "string", "required": false },
                { "name": "content_type", "description": { "en": "Optional: content type" }, "type": "string", "required": false },
                { "name": "source", "description": { "en": "Optional: source" }, "type": "string", "required": false },
                { "name": "credibility", "description": { "en": "Optional: credibility 0-1" }, "type": "number", "required": false },
                { "name": "importance", "description": { "en": "Optional: importance 0-1" }, "type": "number", "required": false },
                { "name": "folder_path", "description": { "en": "Optional: folder path" }, "type": "string", "required": false },
                { "name": "tags", "description": { "en": "Optional: tags (comma-separated string)" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "delete_memory",
            "description": { "en": "Delete a memory node by title (irreversible)." },
            "parameters": [
                { "name": "title", "description": { "en": "Memory title to delete" }, "type": "string", "required": true }
            ]
        },
        {
            "name": "move_memory",
            "description": { "en": "Move memories to another folder in batch. Filter by titles and/or source folder." },
            "parameters": [
                { "name": "target_folder_path", "description": { "en": "Target folder path (empty string means uncategorized)" }, "type": "string", "required": true },
                { "name": "titles", "description": { "en": "Optional: title list (comma/newline separated)" }, "type": "string", "required": false },
                { "name": "source_folder_path", "description": { "en": "Optional: source folder path (empty string means uncategorized)" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "link_memories",
            "description": { "en": "Create a semantic link between two memories." },
            "parameters": [
                { "name": "source_title", "description": { "en": "Source memory title" }, "type": "string", "required": true },
                { "name": "target_title", "description": { "en": "Target memory title" }, "type": "string", "required": true },
                { "name": "link_type", "description": { "en": "Optional: link type (default: related)" }, "type": "string", "required": false },
                { "name": "weight", "description": { "en": "Optional: weight 0-1 (default: 0.7)" }, "type": "number", "required": false },
                { "name": "description", "description": { "en": "Optional: relationship description" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "query_memory_links",
            "description": { "en": "Query memory links (filter by id/source/target/type)." },
            "parameters": [
                { "name": "link_id", "description": { "en": "Optional: link id" }, "type": "number", "required": false },
                { "name": "source_title", "description": { "en": "Optional: source memory title" }, "type": "string", "required": false },
                { "name": "target_title", "description": { "en": "Optional: target memory title" }, "type": "string", "required": false },
                { "name": "link_type", "description": { "en": "Optional: link type" }, "type": "string", "required": false },
                { "name": "limit", "description": { "en": "Optional: limit 1-200, default 20" }, "type": "number", "required": false }
            ]
        },
        {
            "name": "update_memory_link",
            "description": { "en": "Update a memory link (by link_id or source/target/link_type)." },
            "parameters": [
                { "name": "link_id", "description": { "en": "Optional: link ID (preferred)" }, "type": "number", "required": false },
                { "name": "source_title", "description": { "en": "Optional: source title (used when link_id is not provided)" }, "type": "string", "required": false },
                { "name": "target_title", "description": { "en": "Optional: target title (used when link_id is not provided)" }, "type": "string", "required": false },
                { "name": "link_type", "description": { "en": "Optional: current relation type (for unique resolution)" }, "type": "string", "required": false },
                { "name": "new_link_type", "description": { "en": "Optional: new relation type" }, "type": "string", "required": false },
                { "name": "weight", "description": { "en": "Optional: new weight 0-1" }, "type": "number", "required": false },
                { "name": "description", "description": { "en": "Optional: new relationship description" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "delete_memory_link",
            "description": { "en": "Delete a memory link (by link_id or source/target/link_type)." },
            "parameters": [
                { "name": "link_id", "description": { "en": "Optional: link ID (preferred)" }, "type": "number", "required": false },
                { "name": "source_title", "description": { "en": "Optional: source title (used when link_id is not provided)" }, "type": "string", "required": false },
                { "name": "target_title", "description": { "en": "Optional: target title (used when link_id is not provided)" }, "type": "string", "required": false },
                { "name": "link_type", "description": { "en": "Optional: relation type (for unique resolution)" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "update_user_preferences",
            "description": { "en": "Update user preferences (provide at least one field)." },
            "parameters": [
                { "name": "birth_date", "description": { "en": "Optional: birth date (Unix ms timestamp)" }, "type": "number", "required": false },
                { "name": "gender", "description": { "en": "Optional: gender" }, "type": "string", "required": false },
                { "name": "personality", "description": { "en": "Optional: personality" }, "type": "string", "required": false },
                { "name": "identity", "description": { "en": "Optional: identity/role" }, "type": "string", "required": false },
                { "name": "occupation", "description": { "en": "Optional: occupation" }, "type": "string", "required": false },
                { "name": "ai_style", "description": { "en": "Optional: preferred AI interaction style" }, "type": "string", "required": false }
            ]
        }
    ]
}*/

const ExtendedMemoryTools = (function () {

    interface ToolResponse {
        success: boolean;
        message: string;
        data?: any;
    }

    function resolveCallerCardId(): string | undefined {
        if (typeof getCallerCardId !== 'function') {
            return undefined;
        }
        const callerCardId = String(getCallerCardId() || '').trim();
        return callerCardId || undefined;
    }

    async function create_memory(params: { title: string; content: string; content_type?: string; source?: string; folder_path?: string; tags?: string }): Promise<ToolResponse> {
        const result = await Tools.Memory.create({
            title: params.title,
            content: params.content,
            contentType: params.content_type,
            source: params.source,
            folderPath: params.folder_path,
            tags: params.tags,
            callerCardId: resolveCallerCardId(),
        });
        return { success: result.length > 0, message: 'Memory created', data: result };
    }

    async function update_memory(params: { old_title: string; new_title?: string; content?: string; content_type?: string; source?: string; credibility?: number; importance?: number; folder_path?: string; tags?: string }): Promise<ToolResponse> {
        const result = await Tools.Memory.update({
            oldTitle: params.old_title,
            newTitle: params.new_title,
            content: params.content,
            contentType: params.content_type,
            source: params.source,
            credibility: params.credibility,
            importance: params.importance,
            folderPath: params.folder_path,
            tags: params.tags,
            callerCardId: resolveCallerCardId(),
        });
        return { success: result.length > 0, message: 'Memory updated', data: result };
    }

    async function delete_memory(params: { title: string }): Promise<ToolResponse> {
        const result = await Tools.Memory.deleteMemory({
            title: params.title,
            callerCardId: resolveCallerCardId(),
        });
        return { success: result.length > 0, message: 'Memory deleted', data: result };
    }

    async function move_memory(params: { target_folder_path: string; titles?: string; source_folder_path?: string }): Promise<ToolResponse> {
        const titles = params.titles
            ? params.titles.split(/[,\n|]/).map(s => s.trim()).filter(Boolean)
            : undefined;
        const result = await Tools.Memory.move({
            targetFolderPath: params.target_folder_path,
            titles,
            sourceFolderPath: params.source_folder_path,
            callerCardId: resolveCallerCardId(),
        });
        return { success: result.length > 0, message: 'Memory moved', data: result };
    }

    async function link_memories(params: { source_title: string; target_title: string; link_type?: string; weight?: number; description?: string }): Promise<ToolResponse> {
        const result = await Tools.Memory.link({
            sourceTitle: params.source_title,
            targetTitle: params.target_title,
            linkType: params.link_type,
            weight: params.weight,
            description: params.description,
            callerCardId: resolveCallerCardId(),
        });
        return { success: !!result, message: 'Memory link created', data: result };
    }

    async function query_memory_links(params: { link_id?: number; source_title?: string; target_title?: string; link_type?: string; limit?: number }): Promise<ToolResponse> {
        const result = await Tools.Memory.queryLinks({
            linkId: params.link_id,
            sourceTitle: params.source_title,
            targetTitle: params.target_title,
            linkType: params.link_type,
            limit: params.limit,
            callerCardId: resolveCallerCardId(),
        });
        return { success: !!result, message: 'Memory links retrieved', data: result };
    }

    async function update_memory_link(params: { link_id?: number; source_title?: string; target_title?: string; link_type?: string; new_link_type?: string; weight?: number; description?: string }): Promise<ToolResponse> {
        const result = await Tools.Memory.updateLink({
            linkId: params.link_id,
            sourceTitle: params.source_title,
            targetTitle: params.target_title,
            linkType: params.link_type,
            newLinkType: params.new_link_type,
            weight: params.weight,
            description: params.description,
            callerCardId: resolveCallerCardId(),
        });
        return { success: !!result, message: 'Memory link updated', data: result };
    }

    async function delete_memory_link(params: { link_id?: number; source_title?: string; target_title?: string; link_type?: string }): Promise<ToolResponse> {
        const result = await Tools.Memory.deleteLink({
            linkId: params.link_id,
            sourceTitle: params.source_title,
            targetTitle: params.target_title,
            linkType: params.link_type,
            callerCardId: resolveCallerCardId(),
        });
        return { success: result.length > 0, message: 'Memory link deleted', data: result };
    }

    async function update_user_preferences(params: { birth_date?: number; gender?: string; personality?: string; identity?: string; occupation?: string; ai_style?: string }): Promise<ToolResponse> {
        const toolParams: ToolParams = {};
        if (params.birth_date !== undefined) toolParams.birth_date = params.birth_date;
        if (params.gender !== undefined) toolParams.gender = params.gender;
        if (params.personality !== undefined) toolParams.personality = params.personality;
        if (params.identity !== undefined) toolParams.identity = params.identity;
        if (params.occupation !== undefined) toolParams.occupation = params.occupation;
        if (params.ai_style !== undefined) toolParams.ai_style = params.ai_style;

        const result = await toolCall({ name: "update_user_preferences", params: toolParams });
        const success = result.length > 0;
        return { success, message: 'User preferences updated', data: result };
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

        // These tools can change memories or preferences, so the self-test leaves them alone to avoid polluting user data.
        results.push({ tool: 'create_memory', result: { success: null, message: 'not tested, it would write to the memory store' } });
        results.push({ tool: 'update_memory', result: { success: null, message: 'not tested, it would modify the memory store' } });
        results.push({ tool: 'delete_memory', result: { success: null, message: 'not tested, it would delete memory data' } });
        results.push({ tool: 'move_memory', result: { success: null, message: 'not tested, it would move memory folders in bulk' } });
        results.push({ tool: 'link_memories', result: { success: null, message: 'not tested, it would modify memory links' } });
        results.push({ tool: 'query_memory_links', result: { success: null, message: 'not tested, read-only lookup' } });
        results.push({ tool: 'update_memory_link', result: { success: null, message: 'not tested, it would modify memory links' } });
        results.push({ tool: 'delete_memory_link', result: { success: null, message: 'not tested, it would delete memory links' } });
        results.push({ tool: 'update_user_preferences', result: { success: null, message: 'not tested, it would modify user preferences' } });

        complete({
            success: true,
            message: "Extended memory tool package loaded; the destructive tests were skipped",
            data: { results }
        });
    }

    return {
        create_memory: (params: { title: string; content: string; content_type?: string; source?: string; folder_path?: string; tags?: string }) => wrapToolExecution(create_memory, params),
        update_memory: (params: { old_title: string; new_title?: string; content?: string; content_type?: string; source?: string; credibility?: number; importance?: number; folder_path?: string; tags?: string }) => wrapToolExecution(update_memory, params),
        delete_memory: (params: { title: string }) => wrapToolExecution(delete_memory, params),
        move_memory: (params: { target_folder_path: string; titles?: string; source_folder_path?: string }) => wrapToolExecution(move_memory, params),
        link_memories: (params: { source_title: string; target_title: string; link_type?: string; weight?: number; description?: string }) => wrapToolExecution(link_memories, params),
        query_memory_links: (params: { link_id?: number; source_title?: string; target_title?: string; link_type?: string; limit?: number }) => wrapToolExecution(query_memory_links, params),
        update_memory_link: (params: { link_id?: number; source_title?: string; target_title?: string; link_type?: string; new_link_type?: string; weight?: number; description?: string }) => wrapToolExecution(update_memory_link, params),
        delete_memory_link: (params: { link_id?: number; source_title?: string; target_title?: string; link_type?: string }) => wrapToolExecution(delete_memory_link, params),
        update_user_preferences: (params: { birth_date?: number; gender?: string; personality?: string; identity?: string; occupation?: string; ai_style?: string }) => wrapToolExecution(update_user_preferences, params),
        main,
    };
})();

exports.create_memory = ExtendedMemoryTools.create_memory;
exports.update_memory = ExtendedMemoryTools.update_memory;
exports.delete_memory = ExtendedMemoryTools.delete_memory;
exports.move_memory = ExtendedMemoryTools.move_memory;
exports.link_memories = ExtendedMemoryTools.link_memories;
exports.query_memory_links = ExtendedMemoryTools.query_memory_links;
exports.update_memory_link = ExtendedMemoryTools.update_memory_link;
exports.delete_memory_link = ExtendedMemoryTools.delete_memory_link;
exports.update_user_preferences = ExtendedMemoryTools.update_user_preferences;
exports.main = ExtendedMemoryTools.main;
