const D = await import(process.argv[2]);
const out = [];
const campos = ['nombre','fechas','descripcion','nota','notasMedidas','notaBaluartes'];
for (const L of [D.CIUDADELA, D.PUERTA, ...D.LUGARES]) for (const c of campos) if (typeof L[c]==='string') out.push([L.id+'.'+c, L[c]]);
out.push(['META.subtitulo', D.META.subtitulo], ['META.nota', D.META.nota]);
for (const h of D.LINEA_DE_TIEMPO.hitos) out.push(['hito.'+h.anio, h.texto]);
for (const p of D.PASEO.paradas) if (p.texto) out.push(['paseo.'+p.id, p.texto], ['paseo.n', p.nombre]);
const A = D.ASALTO;   // el recorrido de 1807
A.paradas.forEach((p, i) => { for (const c of ['titulo','fecha','texto','supuesto']) out.push([`asalto.${i + 1}.${c}`, p[c]]); });
for (const [id, f] of Object.entries(A.fichas)) for (const c of ['nombre', ...campos.slice(1)]) if (typeof f[c]==='string') out.push([id+'.'+c, f[c]]);
out.push(['asalto.plano', A.plano.pie]);
console.log(JSON.stringify(out, null, 0).replace(/\],\[/g,'],\n['));
