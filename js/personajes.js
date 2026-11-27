// =====================================================================
//  Personajes escondidos (v0.9, pedido de Gus)
// ---------------------------------------------------------------------
//  Es un JUEGO: cada vez que se abre el visor, cada personaje se esconde
//  detrás de una puerta cualquiera de la ciudad, elegida al azar. Que esté
//  en esa casa NO es un dato histórico. Lo que dice la ficha sí lo es: cada
//  dato se verificó en la página de Wikipedia que se cita (consulta del
//  25/11/2026). Sólo aparece en los años en que vivía y andaba por
//  Montevideo según esa misma página. Detrás de la puerta no hay figura 3D:
//  flota su retrato real en un marco (v0.11), el mismo de la ficha (Wikimedia
//  Commons, dominio público), y se cita su autor y fecha.
// =====================================================================
import * as THREE from 'three';

export const PERSONAJES = [
  {
    id: 'artigas', nombre: 'José Gervasio Artigas', vida: '1764-1850', anios: [1797, 1811], figura: 'militar',
    texto: 'Nació en Montevideo el 19 de junio de 1764 y murió en la quinta Ybyray, en Asunción del Paraguay, el 23 de septiembre de 1850. En 1797 entró como soldado raso al cuerpo de Blandengues de Montevideo, y el 5 de septiembre de 1810 fue ascendido a capitán. El 15 de febrero de 1811 dejó a los Blandengues en Colonia del Sacramento y se pasó a la revolución; el 18 de mayo de ese año venció a los españoles en Las Piedras.',
    fuente: 'https://es.wikipedia.org/wiki/Jos%C3%A9_Gervasio_Artigas',
    retrato: { img: 'data/retratos/artigas.jpg', texto: 'Alfred Demersay, dibujado del natural en Paraguay hacia 1846-1847; es el único retrato de Artigas hecho en vida.', licencia: 'Dominio público', enlace: 'https://commons.wikimedia.org/wiki/File:Artigas-Demersay.jpg' },
  },
  {
    id: 'elio', nombre: 'Francisco Javier de Elío', vida: '1767-1822', anios: [1807, 1811], figura: 'militar',
    texto: 'Nació en Pamplona el 5 de marzo de 1767 y murió en Valencia el 4 de septiembre de 1822, ejecutado a garrote. Era gobernador de Montevideo desde 1807. El Consejo de Regencia lo nombró virrey del Río de la Plata el 31 de agosto de 1810, y el 19 de enero de 1811 se instaló en Montevideo como capital del virreinato. La Junta de Buenos Aires desconoció su autoridad y le declaró la guerra el 13 de febrero de 1811.',
    fuente: 'https://es.wikipedia.org/wiki/Francisco_Javier_de_El%C3%ADo',
    retrato: { img: 'data/retratos/elio.jpg', texto: 'Atribuido a Miguel Parra, hacia 1815. Museo del Prado.', licencia: 'Dominio público', enlace: 'https://commons.wikimedia.org/wiki/File:General_Francisco_Javier_de_El%C3%ADo_(Museo_del_Prado).jpg' },
  },
  {
    id: 'vigodet', nombre: 'Gaspar de Vigodet', vida: 'c. 1764-1835', anios: [1810, 1814], figura: 'militar',
    texto: 'Habría nacido en Sarrià (Barcelona) hacia 1764 y murió en Madrid a fines de 1835. Nombrado gobernador de Montevideo el 7 de septiembre de 1810, asumió al llegar a la ciudad el 7 de octubre. El 20 de junio de 1814 firmó la capitulación de Montevideo ante Carlos María de Alvear.',
    fuente: 'https://es.wikipedia.org/wiki/Gaspar_de_Vigodet',
    retrato: { img: 'data/retratos/vigodet.jpg', texto: 'Autor desconocido, primera mitad del siglo XIX.', licencia: 'Dominio público', enlace: 'https://commons.wikimedia.org/wiki/File:Vigodet.png' },
  },
  {
    id: 'larranaga', nombre: 'Dámaso Antonio Larrañaga', vida: '1771-1848', anios: [1804, 1847], figura: 'cura',
    texto: 'Nació en Montevideo el 9 de diciembre de 1771 y murió en la misma ciudad el 16 de febrero de 1848. Sacerdote, naturalista y botánico, era teniente cura de la Matriz desde 1804. Lo expulsaron de Montevideo en 1811, después de Las Piedras. En mayo de 1816 fue nombrado director de la Biblioteca pública.',
    fuente: 'https://es.wikipedia.org/wiki/D%C3%A1maso_Antonio_Larra%C3%B1aga',
    retrato: { img: 'data/retratos/larranaga.jpg', texto: 'Autor y fecha sin datos en la ficha de Wikimedia Commons.', licencia: 'Dominio público', enlace: 'https://commons.wikimedia.org/wiki/File:D%C3%A1maso_Antonio_Larra%C3%B1aga.jpg' },
  },
  {
    id: 'perez_castellano', nombre: 'José Manuel Pérez Castellano', vida: '1743-1815', anios: [1773, 1815], figura: 'cura',
    texto: 'Nació en Montevideo el 19 de marzo de 1743 y murió el 5 de septiembre de 1815. Sacerdote, político y agricultor, desde 1773 tuvo su chacra en el arroyo Miguelete. Dejó sus libros, su casa y sus rentas para crear una biblioteca pública. Sus «Observaciones sobre agricultura» se publicaron después de su muerte, en 1848.',
    fuente: 'https://es.wikipedia.org/wiki/Jos%C3%A9_Manuel_P%C3%A9rez_Castellano',
    retrato: { img: 'data/retratos/perez_castellano.jpg', texto: 'Grabado de Alfredo Godel en El Indiscreto, n.º 40, 1 de marzo de 1885 (posterior a su muerte).', licencia: 'Dominio público', enlace: 'https://commons.wikimedia.org/wiki/File:Manuel_P%C3%A9rez_Castellanos_ElIndiscreto_n40.jpg' },
  },
  {
    id: 'acuna', nombre: 'Francisco Acuña de Figueroa', vida: '1791-1862', anios: [1806, 1814], figura: 'civil',
    texto: 'Nació en Montevideo el 3 de septiembre de 1791 y murió en la misma ciudad el 6 de octubre de 1862. Poeta. Fue leal a los gobiernos de Elío y de Vigodet, y al caer Montevideo en 1814 se exilió en la corte portuguesa de Río de Janeiro. Escribió la letra del Himno Nacional del Uruguay y la del Paraguay.',
    fuente: 'https://es.wikipedia.org/wiki/Francisco_Acu%C3%B1a_de_Figueroa',
    retrato: { img: 'data/retratos/acuna.jpg', texto: 'Autor y fecha sin datos en la ficha de Wikimedia Commons.', licencia: 'Dominio público', enlace: 'https://commons.wikimedia.org/wiki/File:Francisco_Acu%C3%B1a_de_Figueroa_01.jpg' },
  },
  {
    id: 'oribe', nombre: 'Manuel Oribe', vida: '1792-1857', anios: [1807, 1857], figura: 'civil',
    texto: 'Manuel Ceferino Oribe y Viana nació el 26 de agosto de 1792 y murió en el Paso del Molino, en Montevideo, el 12 de noviembre de 1857. Se sumó a la revolución desde el comienzo; su bautismo de fuego fue la batalla del Cerrito, el 31 de diciembre de 1812. Fue presidente de la República entre 1835 y 1838.',
    fuente: 'https://es.wikipedia.org/wiki/Manuel_Oribe',
    retrato: { img: 'data/retratos/oribe.jpg', texto: 'Eduardo Carbajal, óleo de 1882 (posterior a su muerte).', licencia: 'Dominio público', enlace: 'https://commons.wikimedia.org/wiki/File:Eduardo_Carbajal_-_Brigadier_General_Manuel_Oribe.png' },
  },
];

// Cuadro flotante (v0.11, pedido de Gus: «no hacer modelo los personajes, quedan poco serios»).
// En la pieza vacía, detrás de la puerta, flota el retrato REAL (el mismo de la ficha: Wikimedia Commons,
// dominio público) en un marco dorado, con una placa con el nombre y las fechas. No hay figura 3D.
// Mira hacia +z (hacia la puerta). Mide ~0,8 × 1,2 m con el marco; la placa va debajo.
export function cuadro(P) {
  const G = new THREE.Group();
  // sin sombreado (Basic): el cuadro se lee igual en la penumbra de la pieza
  const marco = new THREE.MeshBasicMaterial({ color: 0xb48c46, toneMapped: false });
  const moldura = new THREE.MeshBasicMaterial({ color: 0xd8b56a, toneMapped: false });
  const fondo = new THREE.MeshBasicMaterial({ color: 0x3a2a1c, toneMapped: false });
  const armar = (tex, k) => {
    const H = 0.96, W = H * k, B = 0.09;
    const lienzo = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex, color: 0xf2ece0, toneMapped: false }));
    lienzo.position.set(0, 0, 0.035); G.add(lienzo);
    const tabla = new THREE.Mesh(new THREE.BoxGeometry(W + 2 * B + 0.04, H + 2 * B + 0.04, 0.05), fondo); G.add(tabla);
    // marco: cuatro listones con una moldura encima
    for (const [w, h, x, y] of [[W + 2 * B, B, 0, (H + B) / 2], [W + 2 * B, B, 0, -(H + B) / 2], [B, H, -(W + B) / 2, 0], [B, H, (W + B) / 2, 0]]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.07), marco); l.position.set(x, y, 0.04); G.add(l);
      const f = new THREE.Mesh(new THREE.BoxGeometry(w > h ? w * 0.96 : w * 0.45, w > h ? h * 0.45 : h * 0.96, 0.03), moldura); f.position.set(x, y, 0.085); G.add(f);
    }
    // placa con nombre y fechas
    const c = document.createElement('canvas'); c.width = 512; c.height = 96;
    const x = c.getContext('2d');
    x.fillStyle = '#d9c38a'; x.fillRect(0, 0, 512, 96); x.strokeStyle = '#7a6230'; x.lineWidth = 6; x.strokeRect(3, 3, 506, 90);
    x.fillStyle = '#2a2116'; x.textAlign = 'center'; x.font = '600 34px Georgia, serif'; x.fillText(P.nombre, 256, 44, 490);
    x.font = 'italic 26px Georgia, serif'; x.fillText(P.vida, 256, 78);
    const pt = new THREE.CanvasTexture(c); pt.colorSpace = THREE.SRGBColorSpace;
    const placa = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.116), new THREE.MeshBasicMaterial({ map: pt, toneMapped: false }));
    placa.position.set(0, -(H / 2 + B + 0.16), 0.02); G.add(placa);
    G.traverse((o) => { o.renderOrder = G.userData.orden ?? 0; });
    G.userData.alListo?.();
  };
  // el marco toma la proporción del retrato: se arma cuando la imagen llegó
  new THREE.TextureLoader().load(P.retrato.img, (t) => { t.colorSpace = THREE.SRGBColorSpace; armar(t, t.image.width / t.image.height); });
  return G;
}
