import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptsDir = dirname(fileURLToPath(import.meta.url));

export const projectRoot = resolve(scriptsDir, '..');
export const dataMarker = 'list-mf.yaml';

export const legacyDataDir = resolve(projectRoot, 'public', 'data');
export const siblingDataDir = resolve(projectRoot, '..', 'mfdownload-data', 'data');

function describeInvalidDataDir(path, source) {
  return `${source} 指向的数据目录无效：${path}（缺少 ${dataMarker} 或目录不存在）`;
}

export function hasDataFiles(dataDir) {
  return Boolean(dataDir) && existsSync(resolve(dataDir, dataMarker));
}

/**
 * 解析站点使用的可编辑数据目录。
 *
 * 显式传入 dataDir，或 MFD_DATA_DIR / DATA_DIR 环境变量具有最高优先级；配置无效时
 * 直接报错，避免静默回退到另一份数据。未显式配置时依次尝试同级数据仓和迁移前的
 * public/data，便于开发及过渡期间使用。
 */
export function resolveDataDir(options = {}) {
  const { dataDir, env = process.env } = options;
  const explicit = dataDir || env.MFD_DATA_DIR || env.DATA_DIR;

  if (explicit) {
    const resolved = resolve(explicit);
    if (!hasDataFiles(resolved)) {
      const source = dataDir
        ? 'dataDir'
        : (env.MFD_DATA_DIR ? 'MFD_DATA_DIR' : 'DATA_DIR');
      throw new Error(describeInvalidDataDir(resolved, source));
    }
    return resolved;
  }

  for (const candidate of [siblingDataDir, legacyDataDir]) {
    if (hasDataFiles(candidate)) return candidate;
  }

  throw new Error(
    `找不到数据目录。请设置 MFD_DATA_DIR 指向 mfdownload-data/data，` +
    `或将其克隆到 ${siblingDataDir}。`
  );
}
