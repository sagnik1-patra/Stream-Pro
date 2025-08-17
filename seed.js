// Download free videos + thumbs locally and populate data.json
import fs from 'fs';
import path from 'path';
import fetch from 'node-fetch';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT = path.join(__dirname, '..');
const DB_PATH = path.join(ROOT, 'data.json');
const SEED_PATH = path.join(ROOT, 'seed_videos.json');
const VDIR = path.join(ROOT, 'uploads', 'videos');
const TDIR = path.join(ROOT, 'uploads', 'thumbs');

for (const p of [VDIR, TDIR]) fs.mkdirSync(p, { recursive: true });

function slugify(s){ return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''); }

async function download(url, dest){
  if (fs.existsSync(dest)) { console.log('✓ exists', path.basename(dest)); return true; }
  console.log('↓', url);
  const res = await fetch(url);
  if (!res.ok) { console.warn('! fail', res.status, url); return false; }
  const out = fs.createWriteStream(dest);
  await new Promise((resolve, reject) => { res.body.pipe(out); res.body.on('error', reject); out.on('finish', resolve); });
  console.log('✓', path.basename(dest));
  return true;
}

const seed = JSON.parse(fs.readFileSync(SEED_PATH, 'utf-8'));
let db = { videos: [], comments: [], likes: [], subscriptions: [], nextVideoId: 1, nextCommentId: 1 };
try { db = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8')); } catch {}

for (const item of seed){
  const base = slugify(item.title);
  const vExt = path.extname(new URL(item.videoUrl).pathname) || '.mp4';
  const tExt = path.extname(new URL(item.thumbUrl).pathname) || '.jpg';
  const vName = `${base}${vExt}`;
  const tName = `${base}${tExt}`;
  const vPath = path.join(VDIR, vName);
  const tPath = path.join(TDIR, tName);

  const okV = await download(item.videoUrl, vPath);
  const okT = await download(item.thumbUrl, tPath);

  db.videos.push({
    id: db.nextVideoId++,
    title: item.title,
    description: item.description,
    channel: item.channel,
    tags: item.tags || [],
    createdAt: item.createdAt,
    views: Math.floor(200000 + Math.random()*2000000),
    localVideo: okV ? `/videos/${vName}` : null,
    localThumb: okT ? `/thumbs/${tName}` : null,
    videoUrl: item.videoUrl,
    thumbUrl: item.thumbUrl
  });
}

fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
console.log('Seeded', db.videos.length, 'videos');
