import { randomUUID } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_FILE = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'vacancies.json');

export function createItemsRepository(filePath = DATA_FILE) {
  let writeQueue = Promise.resolve();

  async function readAll() {
    const records = JSON.parse(await readFile(filePath, 'utf8'));
    if (!Array.isArray(records)) {
      throw new TypeError('Vacancy data must be a JSON array.');
    }
    return records;
  }

  async function writeAll(records) {
    const temporaryPath = `${filePath}.${randomUUID()}.tmp`;
    await writeFile(temporaryPath, `${JSON.stringify(records, null, 2)}\n`, 'utf8');
    await rename(temporaryPath, filePath);
  }

  function serialize(operation) {
    const result = writeQueue.then(operation);
    writeQueue = result.then(() => undefined, () => undefined);
    return result;
  }

  return {
    list: readAll,

    async findById(id) {
      return (await readAll()).find((item) => item.id === id) ?? null;
    },

    insert(item) {
      return serialize(async () => {
        const records = await readAll();
        records.push(item);
        await writeAll(records);
        return item;
      });
    },

    replace(id, item) {
      return serialize(async () => {
        const records = await readAll();
        const index = records.findIndex((record) => record.id === id);
        if (index === -1) return null;
        records[index] = item;
        await writeAll(records);
        return item;
      });
    },

    remove(id) {
      return serialize(async () => {
        const records = await readAll();
        const index = records.findIndex((record) => record.id === id);
        if (index === -1) return false;
        records.splice(index, 1);
        await writeAll(records);
        return true;
      });
    },
  };
}
