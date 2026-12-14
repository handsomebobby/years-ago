// queue/ 보관함을 암호화해 queue.enc 로 만든다(GitHub에 올려 서버가 공개일에 복호화해 공개). 키는 QUEUE_KEY 환경변수 또는 .queue_key 파일(64자리 hex).
// 사용: node tools/queue_pack.mjs      (queue/ 내용이 바뀔 때마다 실행 후 queue.enc 를 커밋)
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const Q = path.join(ROOT, 'queue');
const keyHex = (process.env.QUEUE_KEY || (await fs.readFile(path.join(ROOT, '.queue_key'), 'utf8').catch(() => ''))).trim();
if (!/^[0-9a-f]{64}$/i.test(keyHex)) throw new Error('QUEUE_KEY(.queue_key) 가 없거나 형식이 틀렸습니다');
const key = Buffer.from(keyHex, 'hex');

const files = {};
async function walk(dir, rel = '') {
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name), r = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) await walk(p, r); else files[r] = (await fs.readFile(p)).toString('base64');
  }
}
await fs.stat(Q).then(() => walk(Q)).catch(() => {});
const plain = zlib.gzipSync(Buffer.from(JSON.stringify(files)));
const iv = crypto.randomBytes(12);
const c = crypto.createCipheriv('aes-256-gcm', key, iv);
const enc = Buffer.concat([c.update(plain), c.final()]);
await fs.writeFile(path.join(ROOT, 'queue.enc'), Buffer.concat([iv, c.getAuthTag(), enc]));
console.log('packed', Object.keys(files).length, 'files ->', 'queue.enc', (iv.length + 16 + enc.length), 'bytes');
