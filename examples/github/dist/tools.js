"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toolImpl = void 0;
const wrap_1 = require("./utils/wrap");
const repos_1 = require("./github/repos");
const issues_1 = require("./github/issues");
const pulls_1 = require("./github/pulls");
const contents_1 = require("./github/contents");
const branches_1 = require("./github/branches");
const patch_1 = require("./github/patch");
const fileApply_1 = require("./local/fileApply");
const terminal_1 = require("./local/terminal");
exports.toolImpl = {
    search_repositories: (p) => (0, wrap_1.wrap)(repos_1.searchRepositories, p, 'Repositories searched', 'Repository search failed'),
    get_repository: (p) => (0, wrap_1.wrap)(repos_1.getRepository, p, 'Repository information read', 'Failed to read the repository information'),
    list_issues: (p) => (0, wrap_1.wrap)(issues_1.listIssues, p, 'Issues retrieved', 'Failed to get the issues'),
    create_issue: (p) => (0, wrap_1.wrap)(issues_1.createIssue, p, 'Issue created', 'Failed to create the issue'),
    comment_issue: (p) => (0, wrap_1.wrap)(issues_1.commentIssue, p, 'Comment posted', 'Failed to post the comment'),
    list_issue_comments: (p) => (0, wrap_1.wrap)(issues_1.listIssueComments, p, 'Issue comments retrieved', 'Failed to get the issue comments'),
    list_pull_requests: (p) => (0, wrap_1.wrap)(pulls_1.listPullRequests, p, 'Pull requests retrieved', 'Failed to get the pull requests'),
    create_pull_request: (p) => (0, wrap_1.wrap)(pulls_1.createPullRequest, p, 'Pull request created', 'Failed to create the pull request'),
    get_pull_request: (p) => (0, wrap_1.wrap)(pulls_1.getPullRequest, p, 'Pull request retrieved', 'Failed to get the pull request'),
    merge_pull_request: (p) => (0, wrap_1.wrap)(pulls_1.mergePullRequest, p, 'Pull request merged', 'Failed to merge the pull request'),
    get_file_content: (p) => (0, wrap_1.wrap)(contents_1.getFileContent, p, 'File read', 'Failed to read the file'),
    create_or_update_file: (p) => (0, wrap_1.wrap)(contents_1.createOrUpdateFile, p, 'File committed', 'Failed to commit the file'),
    delete_file: (p) => (0, wrap_1.wrap)(contents_1.deleteFile, p, 'File deleted', 'Failed to delete the file'),
    create_branch: (p) => (0, wrap_1.wrap)(branches_1.createBranch, p, 'Branch created', 'Failed to create the branch'),
    patch_file_in_repo: (p) => (0, wrap_1.wrap)(patch_1.patchFileInRepo, p, 'Repository file patched', 'Failed to patch the repository file'),
    apply_local_replace: (p) => (0, wrap_1.wrap)(fileApply_1.applyLocalReplace, p, 'Local file patched', 'Failed to patch the local file'),
    apply_local_delete: (p) => (0, wrap_1.wrap)(fileApply_1.applyLocalDelete, p, 'Local snippet deleted', 'Failed to delete the local snippet'),
    overwrite_local_file: (p) => (0, wrap_1.wrap)(fileApply_1.overwriteLocalFile, p, 'Local file overwritten', 'Failed to overwrite the local file'),
    terminal_exec: (p) => (0, wrap_1.wrap)(terminal_1.terminalExec, p, 'Terminal command succeeded', 'Terminal command failed')
};
