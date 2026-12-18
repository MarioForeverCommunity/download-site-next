import axios from 'axios';
import { getShowFileSize } from './GlobalSettingsUtil.js';

// OpenList API configuration
const OPENLIST_BASE_URL = 'https://file.marioforever.net';

// 生产站（download.marioforever.net）与 OpenList 同机部署，OpenList 的 5244 端口
// 不暴露公网，由站点自身的运行时后端（/api/v2/filesize）转发；后端不可用时回退到
// 资源站直连。开发环境与 Cloudflare 部署（next.download.marioforever.net）没有
// 这个后端，继续直连资源站。
const SAME_ORIGIN_PROXY_HOSTS = new Set(['download.marioforever.net']);

function usesSameOriginProxy() {
  return typeof window !== 'undefined' && SAME_ORIGIN_PROXY_HOSTS.has(window.location.hostname);
}

// Cache for file info to avoid repeated requests
const fileInfoCache = new Map();
const CACHE_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Format file size to human readable string
 * @param {number} bytes - File size in bytes
 * @returns {string} - Formatted size string
 */
export function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '';

  const units = [
    { name: 'GB', threshold: 1024 * 1024 * 1024 },
    { name: 'MB', threshold: 1024 * 1024 },
    { name: 'KB', threshold: 1024 },
    { name: 'B', threshold: 1 }
  ];

  for (const unit of units) {
    if (bytes >= unit.threshold) {
      const value = bytes / unit.threshold;
      // Show 2 decimal places for GB and MB, 1 for KB, 0 for B
      const decimals = unit.name === 'GB' || unit.name === 'MB' ? 2 : (unit.name === 'KB' ? 1 : 0);
      return `${value.toFixed(decimals)} ${unit.name}`;
    }
  }

  return `${bytes} B`;
}

/**
 * Extract file path from file.marioforever.net URL
 * @param {string} url - Full URL like https://file.marioforever.net/path/to/file.zip
 * @returns {string|null} - Path like /path/to/file.zip
 */
export function extractPathFromUrl(url) {
  if (!url) return null;

  // Check if it's a file.marioforever.net URL
  if (!url.includes('file.marioforever.net')) return null;

  try {
    const urlObj = new URL(url);
    // Decode the pathname to handle encoded Chinese characters
    let path = decodeURIComponent(urlObj.pathname);
    // 资源站直链（/d/ 前缀）的路径需去掉前缀后才是资源站上的实际路径
    if (path.startsWith('/d/')) {
      path = path.slice(3);
    }
    return path;
  } catch (_e) {
    return null;
  }
}

/**
 * Get file info from OpenList API
 * @param {string} path - File path like /Mario Forever/fangames/file.zip
 * @returns {Promise<Object|null>} - File info object with size, name, etc.
 */
export async function getFileInfo(path) {
  if (!path || !getShowFileSize().value) return null;

  // Check cache first
  const cachedInfo = fileInfoCache.get(path);
  if (cachedInfo && Date.now() - cachedInfo.timestamp < CACHE_EXPIRY_MS) {
    return cachedInfo.data;
  }

  try {
    const fileInfo = await fetchFileInfoWithFallback(path);

    if (fileInfo) {
      // Cache the result
      fileInfoCache.set(path, {
        data: fileInfo,
        timestamp: Date.now()
      });

      return fileInfo;
    }

    return null;
  } catch (_e) {
    // Silently fail - don't block the UI if API is unavailable
    console.warn('OpenList API request failed:', _e.message);
    return null;
  }
}

/**
 * 生产站优先走同源后端；后端请求失败（5xx / 网络错误 / 超时）或未取到文件大小时，
 * 回退到资源站直连，避免后端故障时页面完全丢失文件大小。
 * @param {string} path - 资源站上的实际路径
 * @returns {Promise<Object|null>}
 */
async function fetchFileInfoWithFallback(path) {
  if (!usesSameOriginProxy()) {
    return fetchFileInfoFromOpenList(path);
  }

  try {
    const fileInfo = await fetchFileInfoFromSite(path);
    if (fileInfo) {
      return fileInfo;
    }
  } catch (_e) {
    console.warn('Site filesize API request failed, falling back to OpenList:', _e.message);
  }

  return fetchFileInfoFromOpenList(path);
}

/**
 * 生产站：同源后端转发到本机 OpenList
 * @param {string} path - 资源站上的实际路径
 * @returns {Promise<Object|null>}
 */
async function fetchFileInfoFromSite(path) {
  const response = await axios.get('/api/v2/filesize', {
    params: { path },
    timeout: 5000 // 5 seconds timeout
  });

  const size = response.data && response.data.size;
  return typeof size === 'number' && size > 0 ? { size } : null;
}

/**
 * 开发环境 / Cloudflare 部署：直连资源站的 OpenList API
 * @param {string} path - 资源站上的实际路径
 * @returns {Promise<Object|null>}
 */
async function fetchFileInfoFromOpenList(path) {
  // Use POST /api/fs/get to get file info
  const response = await axios.post(
    `${OPENLIST_BASE_URL}/api/fs/get`,
    { path, password: '' },
    {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 5000 // 5 seconds timeout
    }
  );

  if (response.data && response.data.code === 200 && response.data.data) {
    return response.data.data;
  }

  return null;
}

/**
 * Get file size from URL
 * @param {string} url - 资源站 URL
 * @returns {Promise<number|null>} - File size in bytes
 */
export async function getFileSizeFromUrl(url) {
  if (!url) return null;

  // 资源站 URLs: 使用 OpenList API
  const path = extractPathFromUrl(url);
  if (!path) return null;

  const fileInfo = await getFileInfo(path);
  if (fileInfo && fileInfo.size) {
    return fileInfo.size;
  }

  return null;
}

/**
 * Get formatted file size from URL
 * @param {string} url - Full URL
 * @returns {Promise<string>} - Formatted size string like "123.45 MB"
 */
export async function getFormattedFileSize(url) {
  const size = await getFileSizeFromUrl(url);
  return formatFileSize(size);
}

/**
 * Batch fetch file sizes for multiple URLs
 * @param {string[]} urls - Array of URLs
 * @param {(url: string, size: string) => void} [onResult] - Called as soon as a single URL resolves, so callers can render it without waiting for the rest
 * @returns {Promise<Object>} - Map of URL to formatted size
 */
export async function batchFetchFileSizes(urls, onResult) {
  const result = {};

  if (!urls || urls.length === 0 || !getShowFileSize().value) return result;

  // Filter URLs that are from resource site and drop duplicates
  const validUrls = [...new Set(urls.filter(url => url && url.includes('file.marioforever.net')))];

  // Keep at most 5 requests in flight; start the next one as soon as any finishes
  let nextIndex = 0;
  const worker = async () => {
    while (nextIndex < validUrls.length) {
      const url = validUrls[nextIndex++];
      const size = await getFormattedFileSize(url);
      if (size) {
        result[url] = size;
        if (typeof onResult === 'function') {
          onResult(url, size);
        }
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(5, validUrls.length) }, () => worker()));

  return result;
}
