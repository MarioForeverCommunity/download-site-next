import { createReadStream, createWriteStream, existsSync, readdirSync, statSync } from 'fs'
import { rm } from 'fs/promises'
import { join, resolve } from 'path'
import { pipeline } from 'stream/promises'
import { createGzip, createBrotliCompress, constants as zlibConstants } from 'zlib'
import { fileURLToPath } from 'url'

const THRESHOLD = 5120

async function compressFile(filePath, outputPath, algorithm) {
  const readStream = createReadStream(filePath)
  let transform

  if (algorithm === 'gzip') {
    transform = createGzip({ level: 9 })
  } else {
    transform = createBrotliCompress({
      params: {
        [zlibConstants.BROTLI_PARAM_QUALITY]: 11
      }
    })
  }

  await pipeline(readStream, transform, createWriteStream(outputPath))
}

export async function compressDataFiles(options = {}) {
  console.log('Compressing YAML files...')

  if (!options.dataDir) {
    throw new Error('compressDataFiles 需要显式传入 dataDir，拒绝写入源数据目录')
  }
  const dataDir = resolve(options.dataDir)

  if (!existsSync(dataDir)) {
    throw new Error(`待压缩的数据目录不存在：${dataDir}`)
  }

  const files = readdirSync(dataDir)
  const yamlFiles = files.filter(file => file.endsWith('.yaml'))

  for (const file of yamlFiles) {
    const filePath = join(dataDir, file)
    const stats = statSync(filePath)

    if (stats.size < THRESHOLD) {
      console.log(`Skipping ${file} (size: ${stats.size} bytes < threshold: ${THRESHOLD} bytes)`)
      continue
    }

    console.log(`Compressing ${file} (${stats.size} bytes)...`)

    try {
      await Promise.all([
        compressFile(filePath, `${filePath}.gz`, 'gzip'),
        compressFile(filePath, `${filePath}.br`, 'brotli')
      ])
      console.log(`✓ Compressed ${file}`)
    } catch (error) {
      await Promise.allSettled([
        rm(`${filePath}.gz`, { force: true }),
        rm(`${filePath}.br`, { force: true }),
      ])
      throw new Error(`压缩 ${file} 失败：${error.message}`, { cause: error })
    }
  }

  console.log('YAML file compression completed')
  return { dataDir, compressed: yamlFiles.filter(file => statSync(join(dataDir, file)).size >= THRESHOLD) }
}

function parseDataDirArg(argv) {
  const index = argv.indexOf('--data-dir')
  if (index !== -1) return argv[index + 1]
  const inline = argv.find(arg => arg.startsWith('--data-dir='))
  return inline ? inline.slice('--data-dir='.length) : process.env.MFD_COMPRESS_DATA_DIR
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dataDir = parseDataDirArg(process.argv.slice(2))
  if (!dataDir) {
    console.error('用法：node scripts/compress-data.js --data-dir <发布数据目录>')
    process.exitCode = 1
  } else {
    await compressDataFiles({ dataDir })
  }
}
