import { createClient } from '@libsql/client';
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

export async function openDatabase(localFile) {
  const { TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: authToken } = process.env;
  const hosted = process.env.RENDER === 'true' || Boolean(process.env.NF_OBJECT_ID);
  if (Boolean(url) !== Boolean(authToken) || (hosted && !url)) {
    throw Error('Cần đặt TURSO_DATABASE_URL và TURSO_AUTH_TOKEN để dùng database online.');
  }
  if (url && !/^(libsql|https):\/\//i.test(url)) throw Error('TURSO_DATABASE_URL cần dùng libsql:// hoặc https://.');
  if (!url) await mkdir(dirname(localFile), { recursive: true });
  const client = createClient(url ? { url, authToken } : { url: pathToFileURL(localFile).href });
  if (!url) {
    await client.execute('PRAGMA journal_mode = WAL');
    await client.execute('PRAGMA foreign_keys = ON');
  }
  return { client, sql: operations(client) };
}

function operations(connection) {
  const run = (sql, ...args) => connection.execute({ sql, args });
  const all = async (sql, ...args) => (await run(sql, ...args)).rows;
  const get = async (sql, ...args) => (await all(sql, ...args))[0];
  return { get, all, run };
}

export async function inWriteTransaction(client, work) {
  const tx = await client.transaction('write');
  try {
    const result = await work(operations(tx));
    await tx.commit();
    return result;
  } catch (error) {
    if (!tx.closed) await tx.rollback();
    throw error;
  } finally {
    tx.close();
  }
}

