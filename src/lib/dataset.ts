import type { AsyncBuffer, FileMetaData } from 'hyparquet'
import { asyncBufferFromUrl, cachedAsyncBuffer, parquetMetadataAsync } from 'hyparquet'
import type { DataFrame } from './dataframe.ts'
import { parquetDataFrame } from './parquetDataFrame.ts'
import { sortableDataFrame } from './sortableDataFrame.ts'

export interface DataSetEntry {
  name: string
  url: string
}

export interface DataSet extends DataSetEntry {
  byteLength: number
  metadata: FileMetaData
  file: AsyncBuffer
  rows: DataFrame
  df: DataFrame
}
const baseUrl = 'https://public.test.dnstapir.se/parquet-samples/'

export async function listDataSets(signal?: AbortSignal): Promise<DataSetEntry[]> {
  const res = await fetch(new URL('index.json', baseUrl), { signal })
  if (!res.ok) throw new Error(`Failed to fetch index.json: ${res.status}`)

  const data: unknown = await res.json()
  const files = typeof data === 'object' && data !== null && 'files' in data ? data.files : undefined
  const fileName = /^[\w.-]+\.parquet$/
  if (
    !Array.isArray(files) ||
    !files.every((name): name is string => typeof name === 'string' && fileName.test(name))
  ) {
    throw new Error('Invalid index.json format')
  }

  return files.map(name => ({ name, url: new URL(name, baseUrl).href })).sort((a, b) => a.name.localeCompare(b.name))
}

// Local development only: the files in src/parquets/, served by the Vite dev server.
// The DEV check keeps the sample files out of the production build.
const localParquetUrls = import.meta.env.DEV
  ? import.meta.glob<string>('../parquets/*.parquet', { query: '?url', import: 'default' })
  : {}

export async function listLocalDataSets(): Promise<DataSetEntry[]> {
  const entries = await Promise.all(
    Object.entries(localParquetUrls).map(async ([path, url]) => ({
      name: path.split('/').pop() ?? path,
      url: await url(),
    })),
  )
  return entries.sort((a, b) => a.name.localeCompare(b.name))
}

// The dev server reads the server unless the page URL has ?source=local; production always reads the server.
export function usesLocalFiles(dev: boolean, search: string): boolean {
  if (!dev) return false
  const source = new URLSearchParams(search).get('source') || 'remote'
  if (source !== 'local' && source !== 'remote') throw new Error('Invalid ?source= value: use "local" or "remote"')
  return source === 'local'
}

export async function loadDataSet({ name, url }: DataSetEntry): Promise<DataSet> {
  const file = cachedAsyncBuffer(await asyncBufferFromUrl({ url }))
  const metadata = await parquetMetadataAsync(file)
  const rows = parquetDataFrame(file, metadata)
  return {
    name,
    url,
    byteLength: file.byteLength,
    metadata,
    file,
    rows,
    df: sortableDataFrame(rows),
  }
}

export function createDataSetLoader(load = loadDataSet): (entry: DataSetEntry) => Promise<DataSet> {
  const cache = new Map<string, Promise<DataSet>>()
  return entry => {
    let pending = cache.get(entry.url)
    if (!pending) {
      pending = load(entry)
      cache.set(entry.url, pending)
      pending.catch(() => {
        cache.delete(entry.url)
      })
    }
    return pending
  }
}
