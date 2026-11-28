const D = await import(process.argv[2]);
const out = [];
const campos = ['nombre','fechas','descripcion','nota','notasMedidas','notaBaluartes'];
for (const L of [D.CIUDADELA, D.PUERTA, ...D.LUGARES]) for (const c of campos) if (typeof L[c]==='string') out.push([L.id+'.'+c, L[c]]);
out.push(['META.subtitulo', D.META.subtitulo], ['META.nota', D.META.nota]);
for (const h of D.LINEA_DE_TIEMPO.hitos) out.push(['hito.'+h.anio, h.texto]);
for (const p of D.PASEO.paradas) if (p.texto) out.push(['paseo.'+p.id, p.texto], ['paseo.n', p.nombre]);
console.log(JSON.stringify(out, null, 0).replace(/\],\[/g,'],\n['));
