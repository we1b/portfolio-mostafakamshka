"use client";

import type { CmsStoreData } from "@/types/cms";

export const GITHUB_OWNER = "we1b";
export const GITHUB_REPO = "portfolio-mostafakamshka";
export const GITHUB_BRANCH = "main";
export const CMS_FILE_PATH = "content/cms-data.json";
const TOKEN_STORAGE_KEY = "mk_gh_pat_session";

export interface GitHubWorkflowRun {
  id: number;
  name: string;
  status: "queued" | "in_progress" | "completed" | string;
  conclusion: "success" | "failure" | "cancelled" | null;
  html_url: string;
  created_at: string;
  updated_at: string;
  head_commit?: {
    message?: string;
  };
}

export function getStoredGitHubToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredGitHubToken(token: string): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token.trim());
}

export function clearStoredGitHubToken(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
}

async function ghFetch(
  path: string,
  token: string,
  init: RequestInit = {}
): Promise<Response> {
  return fetch(`https://api.github.com${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.headers || {}),
    },
  });
}

function appendCacheBuster(path: string): string {
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}_t=${Date.now()}`;
}

function isShaMismatch(status: number, message: string): boolean {
  return (
    status === 409 ||
    (status === 422 && /does not match/i.test(message)) ||
    /does not match/i.test(message)
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function verifyGitHubToken(token: string): Promise<{
  ok: boolean;
  login?: string;
  error?: string;
}> {
  try {
    const userRes = await ghFetch("/user", token);
    if (!userRes.ok) {
      return {
        ok: false,
        error:
          "Invalid or expired GitHub token. Please check your Fine-Grained PAT.",
      };
    }
    const user = (await userRes.json()) as { login?: string };

    const repoRes = await ghFetch(
      `/repos/${GITHUB_OWNER}/${GITHUB_REPO}`,
      token
    );
    if (!repoRes.ok) {
      return {
        ok: false,
        error: `Token does not have access to ${GITHUB_OWNER}/${GITHUB_REPO}.`,
      };
    }
    const repo = (await repoRes.json()) as {
      permissions?: { push?: boolean };
    };
    if (repo.permissions && !repo.permissions.push) {
      return {
        ok: false,
        error: `Token has read-only access. Grant "Contents: Read and write" on ${GITHUB_OWNER}/${GITHUB_REPO}.`,
      };
    }

    return { ok: true, login: user.login || GITHUB_OWNER };
  } catch {
    return {
      ok: false,
      error: "Network error while contacting GitHub API.",
    };
  }
}

function toBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64Utf8(b64: string): string {
  const clean = b64.replace(/\s+/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export async function fetchLatestFileSha(
  token: string,
  repoPath: string
): Promise<string | undefined> {
  const res = await ghFetch(
    appendCacheBuster(
      `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${repoPath}?ref=${GITHUB_BRANCH}`
    ),
    token
  );
  if (!res.ok) return undefined;
  const data = (await res.json()) as { sha?: string };
  return data.sha;
}

export async function readCmsFromGitHub(token: string): Promise<{
  store: CmsStoreData;
  sha: string;
}> {
  const res = await ghFetch(
    appendCacheBuster(
      `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${CMS_FILE_PATH}?ref=${GITHUB_BRANCH}`
    ),
    token
  );
  if (!res.ok) {
    throw new Error(
      `Failed to read ${CMS_FILE_PATH} from GitHub (${res.status})`
    );
  }
  const data = (await res.json()) as { content: string; sha: string };
  const jsonText = fromBase64Utf8(data.content);
  return {
    store: JSON.parse(jsonText) as CmsStoreData,
    sha: data.sha,
  };
}

/**
 * Commits content/cms-data.json to GitHub.
 * - Always fetches a fresh uncached SHA before PUT.
 * - If GitHub returns a SHA mismatch ("does not match <sha>" / 409),
 *   waits briefly, refetches the latest SHA, and retries ONCE preserving all edits.
 */
export async function commitCmsToGitHub(
  token: string,
  store: CmsStoreData,
  commitMessage: string,
  isDraftOnly: boolean
): Promise<{ commitSha: string; message: string; retried: boolean }> {
  const finalMsg = isDraftOnly ? `${commitMessage} [skip ci]` : commitMessage;
  const contentB64 = toBase64Utf8(JSON.stringify(store, null, 2));

  const attemptPut = async (sha?: string) => {
    const res = await ghFetch(
      `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${CMS_FILE_PATH}`,
      token,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: finalMsg,
          content: contentB64,
          branch: GITHUB_BRANCH,
          ...(sha ? { sha } : {}),
        }),
      }
    );
    if (res.ok) {
      const result = (await res.json()) as { commit?: { sha?: string } };
      return { ok: true as const, commitSha: result.commit?.sha || "" };
    }
    const err = (await res.json().catch(() => ({}))) as { message?: string };
    return {
      ok: false as const,
      status: res.status,
      message: err.message || `GitHub commit failed (${res.status})`,
    };
  };

  const initialSha = await fetchLatestFileSha(token, CMS_FILE_PATH);
  const first = await attemptPut(initialSha);
  if (first.ok) {
    return { commitSha: first.commitSha, message: finalMsg, retried: false };
  }

  if (isShaMismatch(first.status, first.message)) {
    await sleep(350);
    const freshSha = await fetchLatestFileSha(token, CMS_FILE_PATH);
    const second = await attemptPut(freshSha);
    if (second.ok) {
      return { commitSha: second.commitSha, message: finalMsg, retried: true };
    }
    throw new Error(second.message);
  }

  throw new Error(first.message);
}

export async function optimizeImageInBrowser(file: File): Promise<{
  base64: string;
  width: number;
  height: number;
  bytes: number;
  ext: string;
  mimeType: string;
}> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 2560;
      let targetW = img.naturalWidth;
      let targetH = img.naturalHeight;
      if (targetW > maxDim) {
        targetH = Math.round((targetH * maxDim) / targetW);
        targetW = maxDim;
      }

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas 2D context unavailable"));
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Failed to encode WebP image"));
            return;
          }
          const reader = new FileReader();
          reader.onloadend = () => {
            const dataUrl = String(reader.result || "");
            const base64 = dataUrl.split(",")[1] || "";
            resolve({
              base64,
              width: targetW,
              height: targetH,
              bytes: blob.size,
              ext: "webp",
              mimeType: "image/webp",
            });
          };
          reader.readAsDataURL(blob);
        },
        "image/webp",
        0.88
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Invalid image file: ${file.name}`));
    };
    img.src = objectUrl;
  });
}

export async function uploadImageToGitHub(
  token: string,
  repoPath: string,
  base64Content: string,
  commitMessage: string
): Promise<{ url: string; sha: string }> {
  const attemptPut = async (sha?: string) => {
    const res = await ghFetch(
      `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${repoPath}`,
      token,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: `${commitMessage} [skip ci]`,
          content: base64Content,
          branch: GITHUB_BRANCH,
          ...(sha ? { sha } : {}),
        }),
      }
    );
    if (res.ok) {
      const data = (await res.json()) as { content?: { sha?: string } };
      return {
        ok: true as const,
        url: `/${repoPath.replace(/^public\//, "")}`,
        sha: data.content?.sha || "",
      };
    }
    const err = (await res.json().catch(() => ({}))) as { message?: string };
    return {
      ok: false as const,
      status: res.status,
      message: err.message || `Failed to upload ${repoPath}`,
    };
  };

  const existingSha = await fetchLatestFileSha(token, repoPath);
  const first = await attemptPut(existingSha);
  if (first.ok) {
    return { url: first.url, sha: first.sha };
  }

  if (isShaMismatch(first.status, first.message)) {
    await sleep(300);
    const freshSha = await fetchLatestFileSha(token, repoPath);
    const second = await attemptPut(freshSha);
    if (second.ok) {
      return { url: second.url, sha: second.sha };
    }
    throw new Error(second.message);
  }

  throw new Error(first.message);
}

export async function fetchLatestWorkflowRuns(
  token: string
): Promise<GitHubWorkflowRun[]> {
  const res = await ghFetch(
    appendCacheBuster(
      `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/actions/runs?per_page=3`
    ),
    token
  );
  if (!res.ok) return [];
  const data = (await res.json()) as { workflow_runs?: GitHubWorkflowRun[] };
  return data.workflow_runs || [];
}
