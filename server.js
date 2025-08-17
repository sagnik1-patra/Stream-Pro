import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Paths
const DB_PATH = path.join(__dirname, 'data.json');
const FRONTEND_PATH = path.join(__dirname, '../frontend');
const UPLOADS_VIDEOS = path.join(__dirname, 'uploads', 'videos');
const UPLOADS_THUMBS = path.join(__dirname, 'uploads', 'thumbs');

for (const p of [UPLOADS_VIDEOS, UPLOADS_THUMBS]) fs.mkdirSync(p, { recursive: true });

// Simple JSON "DB"
function loadDB(){
  try { return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8')); } catch { return {
    videos: [], comments: [], likes: [], subscriptions: [], nextVideoId: 1, nextCommentId: 1
  }; }
}
function saveDB(db){ fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2)); }
if (!fs.existsSync(DB_PATH)) saveDB(loadDB());

// Auth-lite: user id from header X-User
function requireUser(req, res, next){
  const uid = (req.headers['x-user'] || '').toString().trim();
  if (!uid) return res.status(400).json({ error: 'Missing X-User header' });
  req.userId = uid;
  next();
}

// Serve frontend
app.use('/', express.static(FRONTEND_PATH, { extensions: ['html'] }));

// Serve media
app.use('/videos', express.static(UPLOADS_VIDEOS, { acceptRanges: true, fallthrough: true }));
app.use('/thumbs', express.static(UPLOADS_THUMBS));

// Multer for uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, file.fieldname === 'video' ? UPLOADS_VIDEOS : UPLOADS_THUMBS);
  },
  filename: (req, file, cb) => {
    const safe = Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, safe);
  }
});
const upload = multer({ storage });

// Helpers
function videoPublic(v){
  // Aggregate like counts
  const db = loadDB();
  const likes = db.likes.filter(x => x.videoId === v.id && x.value === 1).length;
  const dislikes = db.likes.filter(x => x.videoId === v.id && x.value === -1).length;
  return {
    id: v.id, title: v.title, description: v.description, channel: v.channel,
    tags: v.tags || [], createdAt: v.createdAt, views: v.views || 0,
    localVideo: v.localVideo || null, localThumb: v.localThumb || null,
    videoUrl: v.videoUrl || null, thumbUrl: v.thumbUrl || null,
    likes, dislikes
  };
}

function ensureSeeded(){
  const db = loadDB();
  if (db.videos.length) return;
  const seed = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed_videos.json'), 'utf-8'));
  for (const item of seed){
    db.videos.push({
      id: db.nextVideoId++,
      title: item.title,
      description: item.description,
      channel: item.channel,
      tags: item.tags || [],
      createdAt: item.createdAt,
      views: Math.floor(200000 + Math.random()*2000000),
      localVideo: null,
      localThumb: null,
      videoUrl: item.videoUrl,
      thumbUrl: item.thumbUrl
    });
  }
  saveDB(db);
}
ensureSeeded();

// Routes
app.get('/api/videos', (req, res) => {
  const q = (req.query.q || '').toString().trim().toLowerCase();
  const tag = (req.query.tag || '').toString().trim().toLowerCase();
  let { videos } = loadDB();
  if (q) {
    videos = videos.filter(v =>
      v.title.toLowerCase().includes(q) ||
      (v.description||'').toLowerCase().includes(q) ||
      (v.channel||'').toLowerCase().includes(q)
    );
  }
  if (tag) {
    videos = videos.filter(v => (v.tags||[]).map(t=>t.toLowerCase()).includes(tag));
  }
  videos = videos.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(videos.map(videoPublic));
});

app.get('/api/videos/:id', (req, res) => {
  const db = loadDB();
  const v = db.videos.find(x => String(x.id) === String(req.params.id));
  if (!v) return res.status(404).json({ error: 'Not found' });
  v.views = (v.views || 0) + 1;
  saveDB(db);
  res.json(videoPublic(v));
});

app.get('/api/videos/:id/comments', (req, res) => {
  const db = loadDB();
  const arr = db.comments.filter(c => String(c.videoId) === String(req.params.id))
    .sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(arr);
});

app.post('/api/videos/:id/comments', requireUser, (req, res) => {
  const { author = 'Anonymous', text = '' } = req.body || {};
  const db = loadDB();
  const vid = db.videos.find(v => String(v.id) === String(req.params.id));
  if (!vid) return res.status(404).json({ error: 'Video not found' });
  if (!text || !text.trim()) return res.status(400).json({ error: 'Text required' });
  const c = {
    id: db.nextCommentId++,
    videoId: vid.id,
    userId: req.userId,
    author: String(author).slice(0,60),
    text: String(text).slice(0, 2000),
    createdAt: new Date().toISOString()
  };
  db.comments.push(c);
  saveDB(db);
  res.json(c);
});

app.post('/api/videos/:id/like', requireUser, (req, res) => {
  const { action } = req.body || {};
  const db = loadDB();
  const vid = db.videos.find(v => String(v.id) === String(req.params.id));
  if (!vid) return res.status(404).json({ error: 'Video not found' });

  // action: like | dislike | clear
  db.likes = db.likes.filter(x => !(x.userId === req.userId && x.videoId === vid.id));
  if (action === 'like') db.likes.push({ userId: req.userId, videoId: vid.id, value: 1 });
  else if (action === 'dislike') db.likes.push({ userId: req.userId, videoId: vid.id, value: -1 });
  saveDB(db);

  const likes = db.likes.filter(x => x.videoId === vid.id && x.value === 1).length;
  const dislikes = db.likes.filter(x => x.videoId === vid.id && x.value === -1).length;
  const userEntry = db.likes.find(x => x.videoId === vid.id && x.userId === req.userId);
  res.json({ likes, dislikes, userLike: userEntry ? userEntry.value : 0 });
});

app.post('/api/channel/:name/subscribe', requireUser, (req, res) => {
  const channel = decodeURIComponent(req.params.name);
  const { subscribe } = req.body || {};
  const db = loadDB();
  db.subscriptions = db.subscriptions.filter(s => !(s.userId === req.userId && s.channel === channel));
  if (subscribe) db.subscriptions.push({ userId: req.userId, channel });
  saveDB(db);
  const isSub = !!db.subscriptions.find(s => s.userId === req.userId && s.channel === channel);
  res.json({ subscribed: isSub });
});

app.get('/api/me', requireUser, (req, res) => {
  const db = loadDB();
  const subs = db.subscriptions.filter(s => s.userId === req.userId).map(s => s.channel);
  const likes = db.likes.filter(l => l.userId === req.userId && l.value === 1).map(l => l.videoId);
  const dislikes = db.likes.filter(l => l.userId === req.userId && l.value === -1).map(l => l.videoId);
  res.json({ userId: req.userId, subscriptions: subs, likes, dislikes });
});

// Upload
app.post('/api/upload', requireUser, upload.fields([{name:'video', maxCount:1}, {name:'thumbnail', maxCount:1}]), (req, res) => {
  const { title='Untitled', description='', tags='' } = req.body || {};
  const db = loadDB();
  const vFile = req.files?.video?.[0];
  if (!vFile) return res.status(400).json({ error: 'video file required' });
  const tFile = req.files?.thumbnail?.[0];
  const entry = {
    id: db.nextVideoId++,
    title: String(title).slice(0, 120),
    description: String(description).slice(0, 5000),
    channel: 'You',
    tags: String(tags).split(',').map(s=>s.trim()).filter(Boolean),
    createdAt: new Date().toISOString(),
    views: 0,
    localVideo: '/videos/' + vFile.filename,
    localThumb: tFile ? ('/thumbs/' + tFile.filename) : null,
    videoUrl: null,
    thumbUrl: null
  };
  db.videos.push(entry);
  saveDB(db);
  res.json({ ok: true, id: entry.id, video: videoPublic(entry) });
});

// Download helper: return the best URL (local or remote)
app.get('/api/videos/:id/download', (req, res) => {
  const db = loadDB();
  const v = db.videos.find(x => String(x.id) === String(req.params.id));
  if (!v) return res.status(404).json({ error: 'Not found' });
  const url = v.localVideo || v.videoUrl;
  if (!url) return res.status(404).json({ error: 'No file' });
  if (url.startsWith('/')) {
    res.redirect(url);
  } else {
    res.json({ url });
  }
});

app.get('/api/health', (_req,res)=>res.json({ok:true}));

app.listen(PORT, () => console.log(`Streeme Pro backend at http://localhost:${PORT}`));
