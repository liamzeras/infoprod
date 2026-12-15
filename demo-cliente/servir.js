// Servidor estático mínimo para ver a demo no navegador (só leitura, só 127.0.0.1). Uso: node demo-cliente/servir.js demo-cliente/app 4331
const http=require('http'),fs=require('fs'),path=require('path');
const raiz=path.resolve(process.argv[2]);const porta=+process.argv[3]||4330;
const tipos={'.html':'text/html; charset=utf-8','.png':'image/png','.mp4':'video/mp4','.css':'text/css','.js':'text/javascript','.md':'text/markdown; charset=utf-8'};
http.createServer((q,r)=>{let p=path.join(raiz,decodeURIComponent(q.url.split('?')[0]));if(!p.startsWith(raiz)){r.writeHead(403);return r.end()}
if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');
if(!fs.existsSync(p)){r.writeHead(404);return r.end('404')}r.writeHead(200,{'Content-Type':tipos[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r)}).listen(porta,'127.0.0.1',()=>console.log('http://127.0.0.1:'+porta));
