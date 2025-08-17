import { API, getUserId } from './common.js';

const form = document.getElementById('uploadForm');
const statusEl = document.getElementById('status');

form.addEventListener('submit', async (e)=>{
  e.preventDefault();
  const fd = new FormData(form);
  statusEl.textContent = 'Uploading…';
  try{
    const res = await fetch(API + '/api/upload', {
      method: 'POST',
      headers: { 'X-User': getUserId() },
      body: fd
    });
    if (!res.ok) throw new Error(await res.text());
    const d = await res.json();
    statusEl.textContent = 'Done! Redirecting…';
    location.href = `/watch.html?id=${d.id}`;
  }catch(err){
    statusEl.textContent = 'Error: ' + err.message;
  }
});
