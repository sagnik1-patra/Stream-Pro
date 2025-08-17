import { API, api, fmtCount, fmtDate } from './common.js';

const grid = document.getElementById('grid');
const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('searchInput');
const chips = document.querySelectorAll('.chip');

function cardHTML(v){
  const thumb = v.localThumb || v.thumbUrl || '';
  const href = `./watch.html?id=${encodeURIComponent(v.id)}`;
  return `
  <a class="card" href="${href}">
    <div class="thumb"><img alt="" src="${thumb}"></div>
    <div class="row">
      <div class="avatar small"><span>✓</span></div>
      <div class="meta">
        <div class="title">${v.title}</div>
        <div class="muted">${v.channel} • ${fmtCount(v.views)} views • ${fmtDate(v.createdAt)}</div>
      </div>
    </div>
  </a>`;
}

async function load(q='', tag=''){
  const url = `/api/videos${q||tag?`?${q?`q=${encodeURIComponent(q)}`:''}${q&&tag?'&':''}${tag?`tag=${encodeURIComponent(tag)}`:''}`:''}`;
  const list = await (await fetch(API + url)).json();
  grid.innerHTML = list.map(cardHTML).join('');
}

searchForm?.addEventListener('submit', (e)=>{
  e.preventDefault();
  const q = searchInput.value.trim();
  const url = q ? `/?q=${encodeURIComponent(q)}` : '/';
  history.pushState({}, '', url);
  const activeChip = document.querySelector('.chip.active');
  const tag = activeChip?.dataset?.tag || '';
  load(q, tag);
});

chips.forEach(ch => ch.addEventListener('click', ()=>{
  chips.forEach(c=>c.classList.remove('active')); ch.classList.add('active');
  const params = new URLSearchParams(location.search);
  const q = params.get('q') || '';
  load(q, ch.dataset.tag || '');
}));

(function init(){
  const params = new URLSearchParams(location.search);
  const q = params.get('q') || '';
  if (q) searchInput.value = q;
  load(q, '');
})();
