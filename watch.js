import { API, api, getUserId, fmtCount, fmtDate, copy } from './common.js';

const player = document.getElementById('player');
const videoTitle = document.getElementById('videoTitle');
const channelName = document.getElementById('channelName');
const stats = document.getElementById('stats');
const description = document.getElementById('description');
const upnext = document.getElementById('upnext');
const likeBtn = document.getElementById('likeBtn');
const dislikeBtn = document.getElementById('dislikeBtn');
const likeCount = document.getElementById('likeCount');
const dislikeCount = document.getElementById('dislikeCount');
const subBtn = document.getElementById('subBtn');
const shareBtn = document.getElementById('shareBtn');
const downloadBtn = document.getElementById('downloadBtn');
const commentForm = document.getElementById('commentForm');
const commentInput = document.getElementById('commentInput');
const commentsList = document.getElementById('commentsList');

function qs(name){ const p = new URLSearchParams(location.search); return p.get(name); }

function sideCardHTML(v){
  const thumb = v.localThumb || v.thumbUrl || '';
  const href = `./watch.html?id=${encodeURIComponent(v.id)}`;
  return `
  <a class="side-card" href="${href}">
    <div class="thumb"><img alt="" src="${thumb}"></div>
    <div class="meta">
      <div class="title">${v.title}</div>
      <div class="muted">${v.channel} • ${fmtCount(v.views)} views</div>
    </div>
  </a>`;
}

function commentHTML(c){
  return `<div class="comment-item">
    <div style="font-weight:600">${c.author}</div>
    <div>${c.text}</div>
    <div class="muted" style="font-size:12px">${new Date(c.createdAt).toLocaleString()}</div>
  </div>`;
}

async function load(){
  const id = qs('id') || '1';
  const v = await (await fetch(`${API}/api/videos/${encodeURIComponent(id)}`)).json();

  // video
  const src = v.localVideo || v.videoUrl;
  player.src = src;
  player.poster = v.localThumb || v.thumbUrl || '';
  videoTitle.textContent = v.title;
  channelName.textContent = v.channel || 'Channel';
  stats.textContent = `${fmtCount(v.views)} views • ${fmtDate(v.createdAt)}`;
  description.textContent = v.description || '';

  likeCount.textContent = v.likes ?? 0;
  dislikeCount.textContent = v.dislikes ?? 0;

  // user state
  const me = await api('/api/me');
  const isSub = me.subscriptions.includes(v.channel);
  subBtn.textContent = isSub ? 'Subscribed' : 'Subscribe';

  // set download link
  const dlRes = await fetch(`${API}/api/videos/${encodeURIComponent(id)}/download`);
  let dl = null; try { dl = await dlRes.json(); } catch {}
  if (dl && dl.url) { downloadBtn.href = dl.url; downloadBtn.removeAttribute('download'); }
  else { downloadBtn.href = src; downloadBtn.setAttribute('download',''); }

  // comments
  const comments = await (await fetch(`${API}/api/videos/${encodeURIComponent(id)}/comments`)).json();
  commentsList.innerHTML = comments.map(commentHTML).join('');

  // up next
  const list = await (await fetch(`${API}/api/videos`)).json();
  const others = list.filter(x => String(x.id) !== String(v.id)).slice(0, 12);
  upnext.innerHTML = others.map(sideCardHTML).join('');

  // handlers
  likeBtn.onclick = async () => {
    const r = await api(`/api/videos/${id}/like`, { method:'POST', body: JSON.stringify({ action: 'like' }) });
    likeCount.textContent = r.likes; dislikeCount.textContent = r.dislikes;
  };
  dislikeBtn.onclick = async () => {
    const r = await api(`/api/videos/${id}/like`, { method:'POST', body: JSON.stringify({ action: 'dislike' }) });
    likeCount.textContent = r.likes; dislikeCount.textContent = r.dislikes;
  };
  shareBtn.onclick = async () => {
    const url = location.origin + `/watch.html?id=${encodeURIComponent(id)}`;
    const ok = await copy(url);
    shareBtn.textContent = ok ? 'Copied!' : 'Share';
    setTimeout(()=> shareBtn.textContent='Share', 1200);
  };
  subBtn.onclick = async () => {
    const subscribe = subBtn.textContent !== 'Subscribed';
    const r = await api(`/api/channel/${encodeURIComponent(v.channel)}/subscribe`, { method:'POST', body: JSON.stringify({ subscribe }) });
    subBtn.textContent = r.subscribed ? 'Subscribed' : 'Subscribe';
  };
  commentForm.onsubmit = async (e) => {
    e.preventDefault();
    const text = commentInput.value.trim();
    if (!text) return;
    const c = await api(`/api/videos/${id}/comments`, { method:'POST', body: JSON.stringify({ author: 'You', text }) });
    commentsList.innerHTML = commentHTML(c) + commentsList.innerHTML;
    commentInput.value='';
  };
}

load();
