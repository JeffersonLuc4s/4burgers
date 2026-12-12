// Empilha as camadas de um hambúrguer e calcula onde cada uma está.
import type { Camada } from "../dados/loja";
import type { Objeto, Sombra } from "./pintor";

interface Ficha {
  altura: number;
  raio: number;
  contorno: string;
  /** quanto a pilha cede quando esta camada pousa */
  impacto: number;
}

const FICHAS: Record<Camada, Ficha> = {
  "pao-de-baixo": { altura: 16, raio: 46, contorno: "#6b3a14", impacto: 0.07 },
  molho: { altura: 1.8, raio: 30, contorno: "#6e0d08", impacto: 0.015 },
  "molho-alho": { altura: 1.8, raio: 30, contorno: "#8f7b45", impacto: 0.015 },
  tomate: { altura: 4.6, raio: 22, contorno: "#7a130c", impacto: 0.018 },
  alface: { altura: 2.6, raio: 50, contorno: "#2f5f14", impacto: 0.015 },
  queijo: { altura: 2.6, raio: 44, contorno: "#9a5c06", impacto: 0.022 },
  carne: { altura: 13, raio: 46, contorno: "#260f06", impacto: 0.085 },
  "carne-smash": { altura: 5.2, raio: 47, contorno: "#1f0c05", impacto: 0.05 },
  bacon: { altura: 2.8, raio: 40, contorno: "#4c120a", impacto: 0.02 },
  cebola: { altura: 2.6, raio: 46, contorno: "#7d3a68", impacto: 0.012 },
  picles: { altura: 2.3, raio: 46, contorno: "#2f4710", impacto: 0.012 },
  "pao-de-cima": { altura: 32, raio: 48, contorno: "#6b3411", impacto: 0.07 },
};

/** Uma parte que cai sozinha. O tomate, por exemplo, são três. */
export interface Parte extends Ficha {
  camada: Camada;
  forma: string;
  /** posição da camada na receita, contando de 0 */
  ordem: number;
  nivel: number;
  z: number;
  lugar: [number, number];
  giro: number;
}

export interface Pose {
  /** altura acima do lugar de descanso */
  h: number;
  giro: number;
  inclina: number;
  rumo: number;
  /** 0 caindo, 1 assentado (molho espalhado, queijo derretido) */
  estado: number;
  /** 1 é o tamanho normal; serve para o ingrediente retirado encolher */
  tamanho?: number;
}

export function empilhar(camadas: Camada[]): Parte[] {
  const partes: Parte[] = [];
  const vezes = new Map<Camada, number>();
  let z = 0;
  camadas.forEach((camada, ordem) => {
    const ficha = FICHAS[camada], vez = vezes.get(camada) ?? 0;
    vezes.set(camada, vez + 1);
    const base = { ...ficha, camada, ordem, nivel: ordem, z };
    if (camada === "tomate") {
      for (let i = 0; i < 3; i++) {
        const a = 0.5 + (i / 3) * Math.PI * 2;
        partes.push({ ...base, forma: `tomate-${i}`, lugar: [Math.cos(a) * 28.6, Math.sin(a) * 28.6], giro: partes.length * 0.7 });
      }
    } else {
      const forma = camada === "carne-smash" ? `carne-smash-${vez % 2}` : camada;
      // a segunda fatia de queijo fica atravessada, para aparecerem oito pontas
      partes.push({ ...base, forma, lugar: [0, 0], giro: partes.length * 0.7 + (camada === "queijo" && vez ? Math.PI / 4 - 1.4 : 0) });
    }
    z += ficha.altura;
  });
  return partes;
}

export const alturaDaPilha = (partes: Parte[]) => Math.max(...partes.map((p) => p.z + p.altura));

const vezes = (a: number[], b: number[]) => {
  const c = new Array<number>(9);
  for (let col = 0; col < 3; col++) for (let lin = 0; lin < 3; lin++) c[col * 3 + lin] = a[lin] * b[col * 3] + a[3 + lin] * b[col * 3 + 1] + a[6 + lin] * b[col * 3 + 2];
  return c;
};
const girarZ = (t: number) => [Math.cos(t), Math.sin(t), 0, -Math.sin(t), Math.cos(t), 0, 0, 0, 1];
/** Inclina `t` na direção `rumo`. */
const inclinar = (t: number, rumo: number) => {
  const c = Math.cos(t), s = Math.sin(t);
  return vezes(girarZ(rumo), vezes([c, 0, -s, 0, 1, 0, s, 0, c], girarZ(-rumo)));
};

const PARADA = (p: Parte): Pose => ({ h: 0, giro: p.giro, inclina: 0, rumo: 0, estado: 1 });

/** Transforma partes e poses em objetos prontos para pintar. `giro` roda o hambúrguer inteiro; `aperto` é a mola da pilha. */
export function posicionar(partes: Parte[], giro: number, poses: (p: Parte, i: number) => Pose | null = PARADA, aperto = 0) {
  const c = Math.cos(giro), s = Math.sin(giro), rodar = girarZ(giro);
  const vivas = partes.flatMap((parte, i) => {
    const pose = poses(parte, i);
    if (!pose) return [];
    const [a, b] = parte.lugar;
    return [{ parte, pose, x: a * c - b * s, y: a * s + b * c }];
  });
  const longe = (h: number) => Math.max(0, 1 - h / 150) ** 1.6;
  const objetos = vivas.map(({ parte, pose, x, y }): Objeto => {
    const cede = Math.max(0, 1 - pose.h / 18) * aperto;
    // quem está logo acima faz sombra aqui: forte no ar, leve depois de pousar
    const sombras = vivas
      .filter((v) => v.parte.ordem > parte.ordem && v.pose.h < 150)
      .filter((v, _, lista) => v.parte.ordem === Math.min(...lista.map((l) => l.parte.ordem)))
      .map((v): Sombra => ({ x: v.x, y: v.y, raio: v.parte.raio * (1 - 0.2 * Math.min(1, v.pose.h / 150)), forca: 0.4 * longe(v.pose.h) }));
    return {
      forma: parte.forma,
      estado: pose.estado,
      giro: vezes(rodar, pose.inclina ? vezes(inclinar(pose.inclina, pose.rumo), girarZ(pose.giro)) : girarZ(pose.giro)),
      x,
      y,
      z: parte.z * (1 - aperto) + pose.h,
      largo: (1 + cede * 0.5) * (pose.tamanho ?? 1),
      alto: (1 - cede) * (pose.tamanho ?? 1),
      nivel: parte.nivel,
      contorno: parte.contorno,
      sombras,
    };
  });
  const base = vivas.find((v) => v.parte.ordem === 0);
  const chao: Sombra[] = base ? [{ x: 5 + base.pose.h * 0.04, y: -3, raio: base.parte.raio * (1.08 - 0.2 * Math.min(1, base.pose.h / 150)), forca: 0.6 * longe(base.pose.h) }] : [];
  return { objetos, chao };
}
