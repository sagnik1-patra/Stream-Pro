export const API = (location.origin.includes('localhost:4000') ? '' : 'http://localhost:4000');

export function getUserId(){
  let id = localStorage.getItem('streeme_user');
  if (!id){
    id = (crypto?.randomUUID?.() || Math.random().toString(36).slice(2)) + '-' + Date.now().toString(36);
    localStorage.setItem('streeme_user', id);
  }
  return id;
}

export async function api(path, opts={}){
  const res = await fetch(API + path, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      'X-User': getUserId(),
      ...(opts.headers||{})
    }
  });
  if (!res.ok) throw new Error((await res.text()) || res.statusText);
  try { return await res.json(); } catch { return null; }
}

export function fmtCount(n){ if(n===undefined||n===null) return ''; const units=['','K','M','B']; let u=0; n=Number(n); while(n>=1000&&u<units.length-1){n/=1000;u++;} return (n%1?n.toFixed(1):n)+units[u]; }
export function fmtDate(iso){ try{ const d=new Date(iso); return d.toLocaleDateString(); }catch{ return ''; } }
export async function copy(text){ try{ await navigator.clipboard.writeText(text); return true; } catch { return false; } }
