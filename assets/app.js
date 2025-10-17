// Inspector de Enlaces - Offline y móvil
(function(){
  // Estado de tema (oscuro/claro) con prefers-color-scheme
  const root = document.documentElement;
  const savedTheme = localStorage.getItem('theme');
  const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
  if(savedTheme === 'light' || (!savedTheme && prefersLight)) root.classList.add('light');
  document.getElementById('btn-theme').addEventListener('click', ()=>{
    root.classList.toggle('light');
    localStorage.setItem('theme', root.classList.contains('light') ? 'light' : 'dark');
  });

  // === Listas y patrones básicos ===
  const suspiciousTLD = new Set(["zip","mov","tk","ga","ml","cf","gq","xyz","top","click","country","link","cam","men","loan","work","kim","science","party","gdn","study","stream","today","live"]);
  const shorteners = new Set(["bit.ly","t.co","goo.gl","tinyurl.com","ow.ly","is.gd","v.gd","cutt.ly","s.id","rebrand.ly","buff.ly","lnkd.in","shorte.st","adf.ly","soo.gd","bl.ink","linktr.ee","shorturl.at"]);
  const baitWords = ["login","signin","verify","secure","update","bonus","gift","airdrop","promo","win","wallet","seed","support","account","bank","appleid","whatsapp","binance","crypto"];
  const dangerousExt = [".apk",".exe",".msi",".bat",".cmd",".scr",".ps1",".pkg"];
  const safeSchemes = new Set(["http:","https:"]);
  const ipRegex = /^(?:\d{1,3}\.){3}\d{1,3}$/;

  function classify(inputUrl){
    const reasons = [];
    let score = 0; 
    let type = "Sitio web";
    let url = inputUrl.trim();
    let u;

    try{
      if(!/^([a-zA-Z][a-zA-Z0-9+.-]*):/.test(url)) url = "https://" + url;
      u = new URL(url);
    }catch(e){
      return { input: inputUrl, type: "URL inválida", score: 10, reasons: ["No se pudo parsear la URL"], normalized: inputUrl };
    }

    const host = u.hostname.toLowerCase();
    const scheme = u.protocol.toLowerCase();
    const tld = host.split(".").pop();
    const port = u.port ? parseInt(u.port,10) : (scheme === "http:" ? 80 : scheme === "https:" ? 443 : null);
    const path = (u.pathname||"") + (u.search||"") + (u.hash||"");

    if(!safeSchemes.has(scheme)){
      type = scheme.replace(":","") + " URI";
      if(scheme === "javascript:") { score += 6; reasons.push("Esquema javascript: potencialmente peligroso"); }
      else if(scheme === "data:") { score += 4; reasons.push("Esquema data: puede ocultar payload"); }
      else if(scheme === "file:") { score += 5; reasons.push("Esquema file: accede a archivos locales"); }
      else { score += 2; reasons.push("Esquema no estándar"); }
    }

    if(scheme === "http:") { score += 3; reasons.push("HTTP sin cifrado"); }
    if(ipRegex.test(host)) { type = "IP directa"; score += 3; reasons.push("Host es una IP"); }
    if(host.includes("xn--")) { score += 3; reasons.push("Punycode (posible homógrafo)"); }
    const parts = host.split(".");
    if(parts.length >= 5) { score += 2; reasons.push("Demasiados subdominios"); }
    if(u.href.includes("@")) { score += 2; reasons.push("Contiene @ en la URL"); }
    if(port && ![80,443].includes(port)) { score += 2; reasons.push("Puerto no estándar:"+port); }
    if(suspiciousTLD.has(tld)) { score += 2; reasons.push("TLD potencialmente riesgoso (."+tld+")"); }
    if(shorteners.has(host)) { type = "Acortador"; score += 2; reasons.push("Usa acortador (no se ve destino)"); }

    let baitHits = 0;
    const lowerAll = (u.href||"").toLowerCase();
    for(const w of baitWords){ if(lowerAll.includes(w)){ baitHits++; } }
    if(baitHits){ score += Math.min(3, baitHits); reasons.push(`Palabras señuelo (${baitHits})`); }

    const totalLen = u.href.length;
    if(totalLen > 160) { score += 2; reasons.push("URL muy larga"); }
    else if(totalLen > 110) { score += 1; reasons.push("URL larga"); }
    if(path.length > 100) { score += 1; reasons.push("Ruta/Query larga"); }

    const pct = (u.href.match(/%[0-9a-fA-F]{2}/g)||[]).length;
    if(pct >= 8) { score += 2; reasons.push("Demasiado porcentaje de codificación"); }

    for(const ext of dangerousExt){
      if(u.pathname.toLowerCase().endsWith(ext)){
        score += 4; reasons.push("Descarga ejecutable: "+ext);
        type = "Descarga ejecutable"; break;
      }
    }

    if(type === "Sitio web" && u.pathname && u.pathname !== "/"){
      if(/login|account|session|wallet/i.test(u.pathname)) type = "Formulario/Acceso";
      else if(/download|update|setup|install/i.test(u.pathname)) type = "Descarga";
    }

    const normalizedScore = Math.max(1, Math.min(10, Math.round(score)));
    return { input: inputUrl, type, score: normalizedScore, reasons, normalized: u.href };
  }

  function scorePill(score){ return `<span class="pill risk-${score}" title="Riesgo ${score}/10">${score}/10</span>`; }
  function escapeHtml(s){ return s.replace(/[&<>\"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c])); }

  function render(rows){
    const tbody = document.getElementById('tbody');
    tbody.innerHTML = '';
    for(const r of rows){
      const tr = document.createElement('tr');
      const tdUrl = document.createElement('td');
      const tdType = document.createElement('td');
      const tdScore = document.createElement('td');
      const tdWhy = document.createElement('td');

      const clean = escapeHtml(r.normalized);
      tdUrl.innerHTML = `<div style="max-width:480px;word-break:break-all"><a href="#" onclick="event.preventDefault()" title="Por seguridad, los links no se abren desde aquí">${clean}</a></div>`;
      tdType.innerHTML = `<span class="chip">${escapeHtml(r.type)}</span>`;
      tdScore.innerHTML = scorePill(r.score);
      tdWhy.innerHTML = r.reasons.map(x=>`<span class="chip">${escapeHtml(x)}</span>`).join(' ');

      tr.append(tdUrl, tdType, tdScore, tdWhy);
      tbody.appendChild(tr);
    }
    document.getElementById('results').hidden = rows.length === 0;
  }

  function exportCSV(rows){
    const header = ["url","tipo","riesgo","motivos"].join(",");
    const body = rows.map(r=>[
      '"'+r.normalized.replaceAll('"','""')+'"',
      '"'+r.type.replaceAll('"','""')+'"',
      r.score,
      '"'+r.reasons.join('; ').replaceAll('"','""')+'"',
    ].join(",")).join("\n");
    const blob = new Blob([header+"\n"+body], {type:'text/csv;charset=utf-8;'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'reporte_enlaces.csv';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href), 5000);
  }

  const input = document.getElementById('urls');
  let lastRows = [];

  document.getElementById('btn-analyze').addEventListener('click', ()=>{
    const lines = input.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    const rows = lines.map(classify);
    lastRows = rows;
    render(rows);
    if(rows.length) document.getElementById('results').scrollIntoView({behavior:'smooth'});
  });

  document.getElementById('btn-clear').addEventListener('click', ()=>{
    input.value='';
    lastRows = [];
    render([]);
  });

  document.getElementById('btn-examples').addEventListener('click', ()=>{
    input.value = [
      'https://www.banco.com.py',
      'http://login.banco.com.py.verify-account.secure.example.xyz/auth',
      'http://198.51.100.7:8080/update.apk',
      'https://xn--paypol-9za.com/security/login',
      'https://bit.ly/3AbCdEF',
      'javascript:alert(1)',
      'data:text/html;base64,PGgxPkhlbGxvPC9oMT4=',
      'https://example.com/download/setup.exe'
    ].join('\\n');
  });

  document.getElementById('btn-export').addEventListener('click', ()=>{
    if(!lastRows.length){ alert('No hay resultados para exportar.'); return; }
    exportCSV(lastRows);
  });
})();