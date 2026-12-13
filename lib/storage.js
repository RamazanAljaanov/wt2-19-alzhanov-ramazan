import { randomUUID } from 'node:crypto';
import { open, mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { APP_CONFIG } from '../config.js';

export class HistoryCorruptError extends Error {
  constructor() {
    super('History JSON is corrupt.');
    this.logLabel = 'corrupt history JSON';
  }
}

function isHistoryEntry(entry) {
  if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) return false;
  const keys = Object.keys(entry).sort();
  if (keys.join(',') !== 'createdAt,id,input,result') return false;
  return entry.input !== null
    && typeof entry.input === 'object'
    && entry.result !== null
    && typeof entry.result === 'object';
}

export function createHistoryStorage(historyFile) {
  let writeQueue = Promise.resolve();

  async function readEntries() {
    let contents;
    try {
      contents = await readFile(historyFile, 'utf8');
    } catch (error) {
      if (error.code === 'ENOENT') return [];
      throw error;
    }

    let entries;
    try {
      entries = JSON.parse(contents);
    } catch {
      throw new HistoryCorruptError();
    }
    if (!Array.isArray(entries) || entries.some((entry) => !isHistoryEntry(entry))) {
      throw new HistoryCorruptError();
    }
    return entries;
  }

  async function writeEntries(entries) {
    await mkdir(dirname(historyFile), { recursive: true });
    const temporaryFile = `${historyFile}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporaryFile, JSON.stringify(entries, null, 2), {
        encoding: 'utf8',
        flag: 'wx',
        mode: 0o600,
      });
      await rename(temporaryFile, historyFile);
    } catch (error) {
      try {
        await unlink(temporaryFile);
      } catch (cleanupError) {
        if (cleanupError.code !== 'ENOENT') error.cleanupError = cleanupError;
      }
      throw error;
    }
  }

  function enqueueWrite(operation) {
    const pending = writeQueue.then(operation);
    writeQueue = pending.catch(() => {});
    return pending;
  }

  async function initialize() {
    await mkdir(dirname(historyFile), { recursive: true });
    let handle;
    try {
      handle = await open(historyFile, 'wx', 0o600);
      await handle.writeFile('[]\n', 'utf8');
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    } finally {
      await handle?.close();
    }
  }

  async function add(entry) {
    if (!isHistoryEntry(entry)) throw new TypeError('History entry has an invalid shape.');
    return enqueueWrite(async () => {
      const entries = await readEntries();
      entries.unshift(entry);
      await writeEntries(entries.slice(0, APP_CONFIG.maxHistoryEntries));
    });
  }

  async function list(limit = 20) {
    await writeQueue;
    return (await readEntries()).slice(0, limit);
  }

  async function clear() {
    return enqueueWrite(() => writeEntries([]));
  }

  return { initialize, add, list, clear };
}
