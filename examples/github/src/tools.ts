import { wrap } from './utils/wrap';
import { searchRepositories, getRepository } from './github/repos';
import { listIssues, createIssue, commentIssue, listIssueComments } from './github/issues';
import { listPullRequests, createPullRequest, getPullRequest, mergePullRequest } from './github/pulls';
import { getFileContent, createOrUpdateFile, deleteFile } from './github/contents';
import { createBranch } from './github/branches';
import { patchFileInRepo } from './github/patch';
import { applyLocalReplace, applyLocalDelete, overwriteLocalFile } from './local/fileApply';
import { terminalExec } from './local/terminal';

export const toolImpl = {
    search_repositories: (p: any) => wrap(searchRepositories, p, 'Repositories searched', 'Repository search failed'),
    get_repository: (p: any) => wrap(getRepository, p, 'Repository information read', 'Failed to read the repository information'),

    list_issues: (p: any) => wrap(listIssues, p, 'Issues retrieved', 'Failed to get the issues'),
    create_issue: (p: any) => wrap(createIssue, p, 'Issue created', 'Failed to create the issue'),
    comment_issue: (p: any) => wrap(commentIssue, p, 'Comment posted', 'Failed to post the comment'),
    list_issue_comments: (p: any) => wrap(listIssueComments, p, 'Issue comments retrieved', 'Failed to get the issue comments'),

    list_pull_requests: (p: any) => wrap(listPullRequests, p, 'Pull requests retrieved', 'Failed to get the pull requests'),
    create_pull_request: (p: any) => wrap(createPullRequest, p, 'Pull request created', 'Failed to create the pull request'),
    get_pull_request: (p: any) => wrap(getPullRequest, p, 'Pull request retrieved', 'Failed to get the pull request'),
    merge_pull_request: (p: any) => wrap(mergePullRequest, p, 'Pull request merged', 'Failed to merge the pull request'),

    get_file_content: (p: any) => wrap(getFileContent, p, 'File read', 'Failed to read the file'),
    create_or_update_file: (p: any) => wrap(createOrUpdateFile, p, 'File committed', 'Failed to commit the file'),
    delete_file: (p: any) => wrap(deleteFile, p, 'File deleted', 'Failed to delete the file'),
    create_branch: (p: any) => wrap(createBranch, p, 'Branch created', 'Failed to create the branch'),
    patch_file_in_repo: (p: any) => wrap(patchFileInRepo, p, 'Repository file patched', 'Failed to patch the repository file'),

    apply_local_replace: (p: any) => wrap(applyLocalReplace as any, p, 'Local file patched', 'Failed to patch the local file'),
    apply_local_delete: (p: any) => wrap(applyLocalDelete as any, p, 'Local snippet deleted', 'Failed to delete the local snippet'),
    overwrite_local_file: (p: any) => wrap(overwriteLocalFile as any, p, 'Local file overwritten', 'Failed to overwrite the local file'),

    terminal_exec: (p: any) => wrap(terminalExec as any, p, 'Terminal command succeeded', 'Terminal command failed')
};
