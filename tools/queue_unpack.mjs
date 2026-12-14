// queue.enc 를 복호화해 queue/ 로 푼다(서버 빌드에서 사용). QUEUE_KEY 환경변수 또는 .queue_key 파일 필요.
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const keyHex = (process.env.QUEUE_KEY || (await fs.readFile(path.join(ROOT, '.queue_key'), 'utf8').catch(() => ''))).trim();
if (!/^[0-9a-f]{64}$/i.test(keyHex)) throw new Error('QUEUE_KEY 가 없거나 형식이 틀렸습니다');
const buf = await fs.readFile(path.join(ROOT, 'queue.enc'));
const d = crypto.createDecipheriv('aes-256-gcm', Buffer.from(keyHex, 'hex'), buf.subarray(0, 12));
d.setAuthTag(buf.subarray(12, 28));
const files = JSON.parse(zlib.gunzipSync(Buffer.concat([d.update(buf.subarray(28)), d.final()])).toString('utf8'));
const Q = path.join(ROOT, 'queue');
for (const [rel, b64] of Object.entries(files)) {
  const f = path.join(Q, rel);
  await fs.mkdir(path.dirname(f), { recursive: true });
  await fs.writeFile(f, Buffer.from(b64, 'base64'));
}
console.log('unpacked', Object.keys(files).length, 'files');
