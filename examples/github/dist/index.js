"use strict";
/* METADATA
{
  "name": "github",

  "display_name": {
      "en": "GitHub API"
  },
  "description": { "en": "A toolkit built on the GitHub REST API (does not depend on GitHub MCP). Includes GitHub-side operations (repos/issues/PRs/commits/branches/diffs) and local-side utilities (apply_file patch updates, terminal)." },
  "category": "Development",
  "env": [
    {
      "name": "GITHUB_TOKEN",
      "description": { "en": "GitHub API authentication token" },
      "required": true
    },
    {
      "name": "GITHUB_API_BASE_URL",
      "description": { "en": "GitHub API base URL" },
      "required": false,
      "defaultValue": "https://api.github.com"
    }
  ],
  "enabledByDefault": false,
  "tools": [
    {
      "name": "search_repositories",
      "description": { "en": "Search GitHub repositories (/search/repositories)." },
      "parameters": [
        { "name": "query", "description": { "en": "Search keywords (GitHub search query)." }, "type": "string", "required": true },
        { "name": "sort", "description": { "en": "Sort field: stars/forks/help-wanted-issues/updated." }, "type": "string", "required": false },
        { "name": "order", "description": { "en": "Sort order: desc/asc." }, "type": "string", "required": false },
        { "name": "page", "description": { "en": "Page number (default: 1)." }, "type": "number", "required": false },
        { "name": "per_page", "description": { "en": "Items per page (default: 30, max: 100)." }, "type": "number", "required": false }
      ]
    },
    {
      "name": "get_repository",
      "description": { "en": "Get repository information (/repos/{owner}/{repo})." },
      "parameters": [
        { "name": "owner", "description": { "en": "Repository owner." }, "type": "string", "required": true },
        { "name": "repo", "description": { "en": "Repository name." }, "type": "string", "required": true }
      ]
    },
    {
      "name": "list_issues",
      "description": { "en": "List repository issues (/repos/{owner}/{repo}/issues). Note: GitHub issues API also includes PRs by default; use include_pull_requests when needed." },
      "parameters": [
        { "name": "owner", "description": { "en": "Repository owner." }, "type": "string", "required": true },
        { "name": "repo", "description": { "en": "Repository name." }, "type": "string", "required": true },
        { "name": "state", "description": { "en": "open/closed/all (default: open)." }, "type": "string", "required": false },
        { "name": "labels", "description": { "en": "Labels, comma-separated." }, "type": "string", "required": false },
        { "name": "creator", "description": { "en": "Creator login." }, "type": "string", "required": false },
        { "name": "page", "description": { "en": "Page number (default: 1)." }, "type": "number", "required": false },
        { "name": "per_page", "description": { "en": "Items per page (default: 30, max: 100)." }, "type": "number", "required": false },
        { "name": "include_pull_requests", "description": { "en": "Whether to include PRs (default: false; issues only)." }, "type": "boolean", "required": false }
      ]
    },
    {
      "name": "create_issue",
      "description": { "en": "Create an issue (/repos/{owner}/{repo}/issues)." },
      "parameters": [
        { "name": "owner", "description": { "en": "Repository owner." }, "type": "string", "required": true },
        { "name": "repo", "description": { "en": "Repository name." }, "type": "string", "required": true },
        { "name": "title", "description": { "en": "Issue title." }, "type": "string", "required": true },
        { "name": "body", "description": { "en": "Issue body." }, "type": "string", "required": false },
        { "name": "labels", "description": { "en": "Labels array (string array)." }, "type": "array", "required": false },
        { "name": "assignees", "description": { "en": "Assignees array (string array)." }, "type": "array", "required": false }
      ]
    },
    {
      "name": "comment_issue",
      "description": { "en": "Comment on an issue/PR (/repos/{owner}/{repo}/issues/{issue_number}/comments)." },
      "parameters": [
        { "name": "owner", "description": { "en": "Repository owner." }, "type": "string", "required": true },
        { "name": "repo", "description": { "en": "Repository name." }, "type": "string", "required": true },
        { "name": "issue_number", "description": { "en": "Issue number." }, "type": "number", "required": true },
        { "name": "body", "description": { "en": "Comment body." }, "type": "string", "required": true }
      ]
    },
    {
      "name": "list_issue_comments",
      "description": { "en": "List comments on an issue/PR (/repos/{owner}/{repo}/issues/{issue_number}/comments)." },
      "parameters": [
        { "name": "owner", "description": { "en": "Repository owner." }, "type": "string", "required": true },
        { "name": "repo", "description": { "en": "Repository name." }, "type": "string", "required": true },
        { "name": "issue_number", "description": { "en": "Issue number." }, "type": "number", "required": true },
        { "name": "page", "description": { "en": "Page number (default: 1)." }, "type": "number", "required": false },
        { "name": "per_page", "description": { "en": "Items per page (default: 30, max: 100)." }, "type": "number", "required": false }
      ]
    },
    {
      "name": "list_pull_requests",
      "description": { "en": "List pull requests (/repos/{owner}/{repo}/pulls)." },
      "parameters": [
        { "name": "owner", "description": { "en": "Repository owner." }, "type": "string", "required": true },
        { "name": "repo", "description": { "en": "Repository name." }, "type": "string", "required": true },
        { "name": "state", "description": { "en": "open/closed/all (default: open)." }, "type": "string", "required": false },
        { "name": "head", "description": { "en": "Head filter (optional)." }, "type": "string", "required": false },
        { "name": "base", "description": { "en": "Base filter (optional)." }, "type": "string", "required": false },
        { "name": "page", "description": { "en": "Page number (default: 1)." }, "type": "number", "required": false },
        { "name": "per_page", "description": { "en": "Items per page (default: 30, max: 100)." }, "type": "number", "required": false }
      ]
    },
    {
      "name": "create_pull_request",
      "description": { "en": "Create a pull request (/repos/{owner}/{repo}/pulls)." },
      "parameters": [
        { "name": "owner", "description": { "en": "Repository owner." }, "type": "string", "required": true },
        { "name": "repo", "description": { "en": "Repository name." }, "type": "string", "required": true },
        { "name": "title", "description": { "en": "PR title." }, "type": "string", "required": true },
        { "name": "head", "description": { "en": "Head branch, e.g. feature-branch or owner:branch." }, "type": "string", "required": true },
        { "name": "base", "description": { "en": "Base branch, e.g. main." }, "type": "string", "required": true },
        { "name": "body", "description": { "en": "PR body." }, "type": "string", "required": false },
        { "name": "draft", "description": { "en": "Whether this is a draft PR." }, "type": "boolean", "required": false }
      ]
    },
    {
      "name": "get_pull_request",
      "description": { "en": "Get pull request details (/repos/{owner}/{repo}/pulls/{pull_number})." },
      "parameters": [
        { "name": "owner", "description": { "en": "Repository owner." }, "type": "string", "required": true },
        { "name": "repo", "description": { "en": "Repository name." }, "type": "string", "required": true },
        { "name": "pull_number", "description": { "en": "PR number." }, "type": "number", "required": true }
      ]
    },
    {
      "name": "merge_pull_request",
      "description": { "en": "Merge a pull request (/repos/{owner}/{repo}/pulls/{pull_number}/merge)." },
      "parameters": [
        { "name": "owner", "description": { "en": "Repository owner." }, "type": "string", "required": true },
        { "name": "repo", "description": { "en": "Repository name." }, "type": "string", "required": true },
        { "name": "pull_number", "description": { "en": "PR number." }, "type": "number", "required": true },
        { "name": "commit_title", "description": { "en": "Optional: merge commit title." }, "type": "string", "required": false },
        { "name": "commit_message", "description": { "en": "Optional: merge commit message." }, "type": "string", "required": false },
        { "name": "merge_method", "description": { "en": "merge/squash/rebase." }, "type": "string", "required": false }
      ]
    },
    {
      "name": "get_file_content",
      "description": { "en": "Read repository file content (/repos/{owner}/{repo}/contents/{path}). If the API returns base64, it will be decoded and returned as text." },
      "parameters": [
        { "name": "owner", "description": { "en": "Repository owner." }, "type": "string", "required": true },
        { "name": "repo", "description": { "en": "Repository name." }, "type": "string", "required": true },
        { "name": "path", "description": { "en": "File path (e.g. README.md)." }, "type": "string", "required": true },
        { "name": "ref", "description": { "en": "Branch/Tag/SHA (optional)." }, "type": "string", "required": false }
      ]
    },
    {
      "name": "create_or_update_file",
      "description": { "en": "Create or update a repository file and commit it (/repos/{owner}/{repo}/contents/{path}, PUT)." },
      "parameters": [
        { "name": "owner", "description": { "en": "Repository owner." }, "type": "string", "required": true },
        { "name": "repo", "description": { "en": "Repository name." }, "type": "string", "required": true },
        { "name": "path", "description": { "en": "File path." }, "type": "string", "required": true },
        { "name": "message", "description": { "en": "Commit message." }, "type": "string", "required": true },
        { "name": "content", "description": { "en": "File content (base64-encoded as utf-8 text by default)." }, "type": "string", "required": true },
        { "name": "content_encoding", "description": { "en": "utf-8/base64 (default: utf-8)." }, "type": "string", "required": false },
        { "name": "branch", "description": { "en": "Target branch (optional)." }, "type": "string", "required": false },
        { "name": "sha", "description": { "en": "Optional: known sha (when updating a file)." }, "type": "string", "required": false }
      ]
    },
    {
      "name": "patch_file_in_repo",
      "description": { "en": "Patch a repository file by applying diff blocks ([START-REPLACE]/[START-DELETE]) and commit." },
      "parameters": [
        { "name": "owner", "description": { "en": "Repository owner." }, "type": "string", "required": true },
        { "name": "repo", "description": { "en": "Repository name." }, "type": "string", "required": true },
        { "name": "path", "description": { "en": "File path." }, "type": "string", "required": true },
        { "name": "message", "description": { "en": "Commit message." }, "type": "string", "required": true },
        { "name": "patch", "description": { "en": "Diff blocks string (can include multiple blocks)." }, "type": "string", "required": true },
        { "name": "branch", "description": { "en": "Target branch (optional)." }, "type": "string", "required": false }
      ]
    },
    {
      "name": "delete_file",
      "description": { "en": "Delete a repository file and commit (/repos/{owner}/{repo}/contents/{path}, DELETE)." },
      "parameters": [
        { "name": "owner", "description": { "en": "Repository owner." }, "type": "string", "required": true },
        { "name": "repo", "description": { "en": "Repository name." }, "type": "string", "required": true },
        { "name": "path", "description": { "en": "File path." }, "type": "string", "required": true },
        { "name": "message", "description": { "en": "Commit message." }, "type": "string", "required": true },
        { "name": "branch", "description": { "en": "Target branch (optional)." }, "type": "string", "required": false },
        { "name": "sha", "description": { "en": "Optional: known sha (when deleting a file)." }, "type": "string", "required": false }
      ]
    },
    {
      "name": "create_branch",
      "description": { "en": "Create a new branch from an existing branch (/git/refs)." },
      "parameters": [
        { "name": "owner", "description": { "en": "Repository owner." }, "type": "string", "required": true },
        { "name": "repo", "description": { "en": "Repository name." }, "type": "string", "required": true },
        { "name": "new_branch", "description": { "en": "New branch name." }, "type": "string", "required": true },
        { "name": "from_branch", "description": { "en": "Source branch (optional; defaults to default_branch)." }, "type": "string", "required": false }
      ]
    },
    {
      "name": "apply_local_replace",
      "description": { "en": "Run Tools.Files.apply REPLACE on a local file (structured blocks)." },
      "parameters": [
        { "name": "path", "description": { "en": "Local file path." }, "type": "string", "required": true },
        { "name": "old", "description": { "en": "Old content snippet to replace." }, "type": "string", "required": true },
        { "name": "new", "description": { "en": "New content snippet." }, "type": "string", "required": true },
        { "name": "environment", "description": { "en": "android/linux (optional)." }, "type": "string", "required": false }
      ]
    },
    {
      "name": "apply_local_delete",
      "description": { "en": "Run Tools.Files.apply DELETE on a local file (structured blocks)." },
      "parameters": [
        { "name": "path", "description": { "en": "Local file path." }, "type": "string", "required": true },
        { "name": "old", "description": { "en": "Old content snippet to delete." }, "type": "string", "required": true },
        { "name": "environment", "description": { "en": "android/linux (optional)." }, "type": "string", "required": false }
      ]
    },
    {
      "name": "overwrite_local_file",
      "description": { "en": "Overwrite a local file (if it exists, it will be deleted before writing)." },
      "parameters": [
        { "name": "path", "description": { "en": "Local file path." }, "type": "string", "required": true },
        { "name": "content", "description": { "en": "Full file content." }, "type": "string", "required": true },
        { "name": "environment", "description": { "en": "android/linux (optional)." }, "type": "string", "required": false }
      ]
    },
    {
      "name": "terminal_exec",
      "description": { "en": "Execute a command in a terminal session (Tools.System.terminal)." },
      "parameters": [
        { "name": "command", "description": { "en": "Command to execute." }, "type": "string", "required": true },
        { "name": "session_name", "description": { "en": "Session name (optional; default: github_tools_session)." }, "type": "string", "required": false },
        { "name": "close", "description": { "en": "Whether to close the session after execution." }, "type": "boolean", "required": false }
      ]
    },
    {
      "name": "main",
      "description": { "en": "Quick connectivity self-test: fetch a repository and run a repository search, then return results." },
      "parameters": [
        { "name": "owner", "description": { "en": "Repository owner (default: octocat)." }, "type": "string", "required": false },
        { "name": "repo", "description": { "en": "Repository name (default: Hello-World)." }, "type": "string", "required": false },
        { "name": "query", "description": { "en": "Search keyword (default: vexia)." }, "type": "string", "required": false }
      ]
    }
  ]
}
*/
Object.defineProperty(exports, "__esModule", { value: true });
/// <reference path="../../types/index.d.ts" />
const tools_1 = require("./tools");
const repos_1 = require("./github/repos");
const issues_1 = require("./github/issues");
const pulls_1 = require("./github/pulls");
const contents_1 = require("./github/contents");
const branches_1 = require("./github/branches");
const patch_1 = require("./github/patch");
const api_1 = require("./github/api");
exports.search_repositories = tools_1.toolImpl.search_repositories;
exports.get_repository = tools_1.toolImpl.get_repository;
exports.list_issues = tools_1.toolImpl.list_issues;
exports.create_issue = tools_1.toolImpl.create_issue;
exports.comment_issue = tools_1.toolImpl.comment_issue;
exports.list_issue_comments = tools_1.toolImpl.list_issue_comments;
exports.list_pull_requests = tools_1.toolImpl.list_pull_requests;
exports.create_pull_request = tools_1.toolImpl.create_pull_request;
exports.get_pull_request = tools_1.toolImpl.get_pull_request;
exports.merge_pull_request = tools_1.toolImpl.merge_pull_request;
exports.get_file_content = tools_1.toolImpl.get_file_content;
exports.create_or_update_file = tools_1.toolImpl.create_or_update_file;
exports.patch_file_in_repo = tools_1.toolImpl.patch_file_in_repo;
exports.delete_file = tools_1.toolImpl.delete_file;
exports.create_branch = tools_1.toolImpl.create_branch;
exports.apply_local_replace = tools_1.toolImpl.apply_local_replace;
exports.apply_local_delete = tools_1.toolImpl.apply_local_delete;
exports.overwrite_local_file = tools_1.toolImpl.overwrite_local_file;
exports.terminal_exec = tools_1.toolImpl.terminal_exec;
async function main(params) {
    try {
        const owner = String(params?.owner || 'octocat');
        const repo = String(params?.repo || 'Hello-World');
        const query = String(params?.query || 'vexia');
        const path = String(params?.path || 'README.md');
        const enableWrite = params?.enable_write === true;
        const baseUrl = (0, api_1.getBaseUrl)();
        const token = (0, api_1.getToken)();
        const results = {};
        const toErrMsg = (e) => String(e && e.message ? e.message : e);
        const toErrStack = (e) => String(e && e.stack ? e.stack : '');
        const run = async (name, fn) => {
            try {
                const data = await fn();
                return { ok: true, data };
            }
            catch (e) {
                return { ok: false, error: toErrMsg(e), error_stack: toErrStack(e) };
            }
        };
        const summarizeRepo = (r) => r
            ? {
                id: r.id,
                full_name: r.full_name,
                private: r.private,
                default_branch: r.default_branch
            }
            : r;
        const summarizeList = (items) => ({
            count: Array.isArray(items) ? items.length : 0,
            first: Array.isArray(items) && items.length > 0 ? items[0] : null
        });
        results.get_repository = await run('get_repository', async () => summarizeRepo(await (0, repos_1.getRepository)({ owner, repo })));
        results.search_repositories = await run('search_repositories', async () => {
            const r = await (0, repos_1.searchRepositories)({ query, per_page: 5 });
            const items = Array.isArray(r?.items) ? r.items : [];
            return {
                total_count: r?.total_count,
                count: items.length,
                first: items[0] ? { id: items[0].id, full_name: items[0].full_name, stargazers_count: items[0].stargazers_count } : null
            };
        });
        results.list_issues = await run('list_issues', async () => summarizeList(await (0, issues_1.listIssues)({ owner, repo, per_page: 5 })));
        let issueNumber = typeof params?.issue_number === 'number' ? params.issue_number : undefined;
        if (!issueNumber && results.list_issues.ok) {
            const first = results.list_issues.data?.first;
            if (first && typeof first.number === 'number')
                issueNumber = first.number;
        }
        if (issueNumber) {
            results.list_issue_comments = await run('list_issue_comments', async () => summarizeList(await (0, issues_1.listIssueComments)({ owner, repo, issue_number: issueNumber, per_page: 5 })));
        }
        else {
            results.list_issue_comments = { ok: false, skipped: true, reason: 'No issue_number provided and cannot infer from list_issues.' };
        }
        results.list_pull_requests = await run('list_pull_requests', async () => summarizeList(await (0, pulls_1.listPullRequests)({ owner, repo, per_page: 5 })));
        let pullNumber = typeof params?.pull_number === 'number' ? params.pull_number : undefined;
        if (!pullNumber && results.list_pull_requests.ok) {
            const first = results.list_pull_requests.data?.first;
            if (first && typeof first.number === 'number')
                pullNumber = first.number;
        }
        if (pullNumber) {
            results.get_pull_request = await run('get_pull_request', async () => {
                const pr = await (0, pulls_1.getPullRequest)({ owner, repo, pull_number: pullNumber });
                return pr
                    ? {
                        number: pr.number,
                        title: pr.title,
                        state: pr.state,
                        merged: pr.merged,
                        head: pr.head?.ref,
                        base: pr.base?.ref
                    }
                    : pr;
            });
        }
        else {
            results.get_pull_request = { ok: false, skipped: true, reason: 'No pull_number provided and cannot infer from list_pull_requests.' };
        }
        const inferReadableRepoFilePath = async () => {
            if (params?.path) {
                return path;
            }
            try {
                const root = await (0, contents_1.getFileContent)({ owner, repo, path: '' });
                if (!Array.isArray(root)) {
                    return undefined;
                }
                const prefer = ['README.md', 'README', 'readme.md', 'Readme.md', 'README.MD'];
                for (const p of prefer) {
                    const hit = root.find((it) => it && it.type === 'file' && String(it.path || it.name || '') === p);
                    if (hit)
                        return String(hit.path || hit.name);
                }
                const firstFile = root.find((it) => it && it.type === 'file' && (typeof it.path === 'string' || typeof it.name === 'string'));
                if (firstFile)
                    return String(firstFile.path || firstFile.name);
                return undefined;
            }
            catch (e) {
                return undefined;
            }
        };
        const resolvedPath = await inferReadableRepoFilePath();
        if (!resolvedPath) {
            results.get_file_content = { ok: false, skipped: true, reason: 'No readable file found in repo root for get_file_content test.' };
        }
        else {
            results.get_file_content = await run('get_file_content', async () => {
                const f = await (0, contents_1.getFileContent)({ owner, repo, path: resolvedPath });
                return f
                    ? {
                        type: f.type,
                        path: f.path,
                        sha: f.sha,
                        size: f.size,
                        has_decoded_text: typeof f.decoded_text === 'string' && f.decoded_text.length > 0
                    }
                    : f;
            });
        }
        const writeSkipped = (name, reason) => {
            results[name] = { ok: false, skipped: true, reason };
        };
        if (!enableWrite) {
            writeSkipped('create_issue', 'Skipped: enable_write=false (write operation).');
            writeSkipped('comment_issue', 'Skipped: enable_write=false (write operation).');
            writeSkipped('create_branch', 'Skipped: enable_write=false (write operation).');
            writeSkipped('create_or_update_file', 'Skipped: enable_write=false (write operation).');
            writeSkipped('patch_file_in_repo', 'Skipped: enable_write=false (write operation).');
            writeSkipped('delete_file', 'Skipped: enable_write=false (write operation).');
            writeSkipped('create_pull_request', 'Skipped: enable_write=false (write operation).');
            writeSkipped('merge_pull_request', 'Skipped: enable_write=false (write operation).');
        }
        else {
            const ts = Date.now();
            const testBranch = `vexia-test-${ts}`;
            const testPath = `vexia_test_${ts}.txt`;
            const baseBranch = (results.get_repository.ok ? results.get_repository.data?.default_branch : undefined) || 'main';
            results.create_branch = await run('create_branch', async () => (0, branches_1.createBranch)({ owner, repo, new_branch: testBranch, from_branch: baseBranch }));
            results.create_or_update_file = await run('create_or_update_file', async () => (0, contents_1.createOrUpdateFile)({
                owner,
                repo,
                path: testPath,
                message: `vexia test create file ${ts}`,
                content: `vexia github tools self-test ${ts}`,
                content_encoding: 'utf-8',
                branch: testBranch
            }));
            results.patch_file_in_repo = await run('patch_file_in_repo', async () => (0, patch_1.patchFileInRepo)({
                owner,
                repo,
                path: testPath,
                message: `vexia test patch file ${ts}`,
                patch: `[START-REPLACE]\n[OLD]\nvexia github tools self-test ${ts}\n[/OLD]\n[NEW]\nvexia github tools self-test ${ts} (patched)\n[/NEW]\n[END-REPLACE]`,
                branch: testBranch
            }));
            results.delete_file = await run('delete_file', async () => {
                const sha = results.create_or_update_file.ok && results.create_or_update_file.data && results.create_or_update_file.data.content
                    ? results.create_or_update_file.data.content.sha
                    : undefined;
                if (!sha) {
                    throw new Error('Cannot infer sha from create_or_update_file response; pass sha explicitly if needed.');
                }
                return (0, contents_1.deleteFile)({ owner, repo, path: testPath, message: `vexia test delete file ${ts}`, branch: testBranch, sha });
            });
            const canIssue = Boolean(token) && issueNumber !== undefined;
            if (!token) {
                writeSkipped('create_issue', 'Skipped: GITHUB_TOKEN missing (required for write operation).');
            }
            else {
                results.create_issue = await run('create_issue', async () => (0, issues_1.createIssue)({ owner, repo, title: `vexia self-test issue ${ts}`, body: `created by vexia github tools self-test ${ts}` }));
            }
            if (!canIssue) {
                writeSkipped('comment_issue', 'Skipped: need GITHUB_TOKEN and issue_number (or at least one issue from list_issues).');
            }
            else {
                results.comment_issue = await run('comment_issue', async () => (0, issues_1.commentIssue)({ owner, repo, issue_number: issueNumber, body: `vexia self-test comment ${ts}` }));
            }
            const prHead = params?.pr_head ? String(params.pr_head) : '';
            const prBase = params?.pr_base ? String(params.pr_base) : '';
            if (!token) {
                writeSkipped('create_pull_request', 'Skipped: GITHUB_TOKEN missing (required for write operation).');
            }
            else if (!prHead || !prBase) {
                writeSkipped('create_pull_request', 'Skipped: pr_head/pr_base not provided (required to create PR).');
            }
            else {
                results.create_pull_request = await run('create_pull_request', async () => (0, pulls_1.createPullRequest)({ owner, repo, title: `vexia self-test PR ${ts}`, head: prHead, base: prBase, body: `created by vexia self-test ${ts}` }));
            }
            if (!token) {
                writeSkipped('merge_pull_request', 'Skipped: GITHUB_TOKEN missing (required for write operation).');
            }
            else if (!pullNumber) {
                writeSkipped('merge_pull_request', 'Skipped: pull_number missing (required to merge PR).');
            }
            else {
                results.merge_pull_request = await run('merge_pull_request', async () => (0, pulls_1.mergePullRequest)({ owner, repo, pull_number: pullNumber, merge_method: 'merge' }));
            }
        }
        const okCount = Object.values(results).filter((r) => r.ok === true).length;
        const failCount = Object.values(results).filter((r) => r.ok === false && !r.skipped).length;
        const skippedCount = Object.values(results).filter((r) => r.skipped).length;
        complete({
            success: failCount === 0,
            message: failCount === 0
                ? 'GitHub tools main test finished.'
                : `GitHub tools main test finished with failures: failed=${failCount}, ok=${okCount}, skipped=${skippedCount}.`,
            data: {
                baseUrl,
                hasToken: Boolean(token),
                enable_write: enableWrite,
                owner,
                repo,
                summary: { ok: okCount, failed: failCount, skipped: skippedCount },
                results
            }
        });
    }
    catch (error) {
        complete({
            success: false,
            message: `GitHub tools main test failed: ${String(error && error.message ? error.message : error)}`,
            error_stack: String(error && error.stack ? error.stack : '')
        });
    }
}
exports.main = main;
