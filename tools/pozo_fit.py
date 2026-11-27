# =====================================================================
#  Calce del plano de José del Pozo (Montevideo, marzo de 1812, S54) sobre la cuadrícula del modelo
# ---------------------------------------------------------------------
#  Imagen de trabajo: la página del PDF a 60 ppp (2707 × 2200 px):
#     pdftoppm -r 60 -jpeg pozo_1812_213254.pdf hi
#  Puntos de control: cruces de calles. Las calles se midieron como los «valles» del rosa de las manzanas
#  (perfil de columnas y de filas). Columnas: de J. C. Gómez (i = 1) a Guaraní (i = 10), identificadas
#  por la Plaza Mayor (n.º 2 del plano) entre J. C. Gómez e Ituzaingó. Filas: de Piedras (k = -4) a
#  Reconquista (k = 2), identificadas por la plaza entre Rincón y Sarandí.
#  Salida: la transformación afín píxel → modelo y los puntos del plano pasados a metros.
# =====================================================================
import numpy as np
XS = [-106, -187.6, -287.6, -388.0, -483.2, -578.5, -674.7, -772.8, -871.2, -966.0, -1059.9]
ZS = {-4: -384.6, -3: -295.3, -2: -199.5, -1: -102.4, 0: 0, 1: 97.5, 2: 199.8}
COL = {1: 2152, 2: 2017, 3: 1884, 4: 1757, 5: 1628, 6: 1490, 7: 1357, 8: 1223, 9: 1092, 10: 962}
# filas medidas en tres franjas (x ≈ 1355, 1620, 1755): la cuadrícula del plano está girada menos de 1°
FILAS = {1355: {-4: 580, -3: 712, -2: 844, -1: 978, 0: 1117, 1: 1255, 2: 1389},
         1620: {-4: 584, -3: 716, -2: 848, -1: 981, 0: 1122, 1: 1260, 2: 1394},
         1755: {-4: 586, -3: 719, -2: 850, -1: 984, 0: 1124, 1: 1260, 2: 1396}}
src, dst = [], []
for xc, fil in FILAS.items():
    i = min(COL, key=lambda q: abs(COL[q] - xc))
    for k, y in fil.items():
        src.append([COL[i], y]); dst.append([XS[i], ZS[k]])
for i, x in COL.items():                      # columnas a la altura de Rincón (k = -1)
    src.append([x, 981]); dst.append([XS[i], ZS[-1]])
src, dst = np.array(src, float), np.array(dst, float)
A = np.c_[src, np.ones(len(src))]
T, *_ = np.linalg.lstsq(A, dst, rcond=None)
res = dst - A @ T
print('afín (px → m):', np.round(T.T, 5).tolist())
print('error medio %.1f m, máximo %.1f m' % (np.hypot(*res.T).mean(), np.hypot(*res.T).max()))
m = lambda p: (np.array([p[0], p[1], 1.0]) @ T).round(1).tolist()

# Lugares del plano (posición del número o del centro de la obra, en px de la imagen de 60 ppp)
PUNTOS = {
    'control: Cubo del Norte (12 Santiago)': (2324, 476), 'control: Cubo del Sur (1 San Fernando)': (1864, 1609),
    'control: Fuerte de San José (14)': (960, 639), 'control: centro de la Ciudadela (J)': (2424, 1194),
    'bateria 2 San Juan': (1457, 1499), 'bateria 3 San Rafael': (1193, 1424), 'bateria 4 Santo Tomás': (963, 1386),
    'bateria 5 San Joaquín': (862, 1214), 'bateria 6 N. S. del Carmen': (815, 1029), 'bateria 7 San Carlos': (800, 799),
    'bateria 9 San Ruperto': (1038, 609), 'bateria 10 San Francisco': (1300, 504), 'bateria 11 San Antonio': (1774, 422),
    'bateria 13 San Pascual': (2314, 744), 'bateria 14 San Luis': (2367, 1016), 'bateria 18 San Sebastián': (2246, 1294),
    'bateria 19 N. S. del Rosario': (2052, 1457),
}
for n, p in PUNTOS.items(): print(n, m(p))
