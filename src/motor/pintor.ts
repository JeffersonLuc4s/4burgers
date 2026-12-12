// Desenha as formas com a placa de vídeo (WebGL 2), sem biblioteca.
// Um único contexto atende a página toda: ele pinta numa tela escondida e copia para o canvas de cada lugar.
import { BYTES_POR_VERTICE, criarForma } from "./malhas";

/** De onde se olha. O ponto (0, 0, 0) do hambúrguer cai no pixel (x, y); `escala` é quantos pixels vale 1 unidade. */
export interface Vista {
  largura: number;
  altura: number;
  x: number;
  y: number;
  escala: number;
  /** ângulo da câmera acima do horizonte, em graus */
  elevacao: number;
}

export interface Sombra {
  x: number;
  y: number;
  raio: number;
  forca: number;
}

export interface Objeto {
  forma: string;
  estado: number;
  /** matriz 3x3 de rotação, por colunas */
  giro: number[];
  x: number;
  y: number;
  z: number;
  largo: number;
  alto: number;
  /** quem tem nível maior é pintado por cima, como na pilha de verdade */
  nivel: number;
  contorno: string;
  sombras: Sombra[];
}

const AZIMUTE = (40 * Math.PI) / 180;
const MAX_SOMBRAS = 4;

const VERTICE = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec4 aCor;
uniform mat3 uGiro;
uniform vec3 uLugar, uTamanho, uDireita, uBaixo, uOlho;
uniform vec4 uTela; // origem em pixels, 2/largura, 2/altura
uniform float uEscala, uNivel, uTraco;
out vec3 vNormal, vMundo;
out vec4 vCor;
void main() {
  vec3 mundo = uGiro * (aPos * uTamanho) + uLugar;
  vec3 normal = uGiro * aNormal;
  vec2 tela = uTela.xy + vec2(dot(uDireita, mundo), dot(uBaixo, mundo)) * uEscala;
  if (uTraco > 0.0) {
    vec2 fora = vec2(dot(uDireita, normal), dot(uBaixo, normal));
    tela += fora / max(length(fora), 1e-4) * uTraco;
  }
  float perto = dot(uOlho, mundo) + uNivel * 400.0;
  gl_Position = vec4(tela.x * uTela.z - 1.0, 1.0 - tela.y * uTela.w, 0.9 - perto / 6400.0, 1.0);
  vNormal = normal; vMundo = mundo; vCor = aCor;
}`;

// a mesma tinta do modelo original: escurece para um marrom quente e clareia para creme
const COR = `#version 300 es
precision highp float;
in vec3 vNormal, vMundo;
in vec4 vCor;
uniform vec3 uOlho, uLuz, uMeio, uTinta;
uniform float uBrilho, uFolha, uTraco;
uniform vec4 uSombras[${MAX_SOMBRAS}];
out vec4 cor;
void main() {
  if (uTraco > 0.0) { cor = vec4(uTinta, 1.0); return; }
  vec3 n = normalize(vNormal);
  vec3 base = vCor.rgb;
  if (uFolha > 0.5 && !gl_FrontFacing) { n = -n; base = mix(base, vec3(.81, .90, .63), .3); }
  float detalhe = step(.5, vCor.a);
  float brilho = uBrilho * pow(max(dot(n, uMeio), 0.0), 26.0) * (1.0 - detalhe);
  float tom = clamp(.3 + .4 * dot(n, uLuz) + brilho * .6, 0.0, 1.0);
  tom = max(tom, detalhe * .345);
  vec3 c = tom < .62
    ? mix(mix(base, vec3(.114, .043, .039), .62), base, tom / .62)
    : mix(base, vec3(1.0, .957, .847), (tom - .62) / .38 * .62);
  float claro = 1.0;
  for (int i = 0; i < ${MAX_SOMBRAS}; i++) {
    vec4 s = uSombras[i];
    claro *= 1.0 - s.w * (1.0 - smoothstep(s.z * .72, s.z * 1.12, distance(vMundo.xy, s.xy)));
  }
  cor = vec4(mix(vec3(.11, .04, .012), c, claro), 1.0);
}`;

const CHAO_VERTICE = `#version 300 es
uniform vec3 uDireita, uBaixo;
uniform vec4 uTela, uSombra;
uniform float uEscala;
out vec2 vLugar;
void main() {
  vLugar = (vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0) * 1.35;
  vec3 mundo = vec3(uSombra.xy + vLugar * uSombra.z, 0.0);
  vec2 tela = uTela.xy + vec2(dot(uDireita, mundo), dot(uBaixo, mundo)) * uEscala;
  gl_Position = vec4(tela.x * uTela.z - 1.0, 1.0 - tela.y * uTela.w, 0.99, 1.0);
}`;
const CHAO_COR = `#version 300 es
precision highp float;
in vec2 vLugar;
uniform vec4 uSombra;
uniform vec3 uTinta;
out vec4 cor;
void main() {
  float a = uSombra.w * (1.0 - smoothstep(.78, 1.2, length(vLugar)));
  cor = vec4(uTinta * a, a);
}`;

const BRILHO: Record<string, number> = { "pao-de-baixo": 0.08, "pao-de-cima": 0.42, molho: 0.6, "molho-alho": 0.35, carne: 0.05, queijo: 0.3, alface: 0.1, bacon: 0.5, cebola: 0.35, picles: 0.4 };
const brilhoDe = (forma: string) => BRILHO[forma] ?? (forma.startsWith("tomate") ? 0.4 : 0.1);

interface Peca {
  faces: WebGLVertexArrayObject;
  totalFaces: number;
  casca: WebGLVertexArrayObject;
  totalIndices: number;
  folha: boolean;
  memoria: WebGLBuffer[];
}
type Programa = { programa: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

const unitario = (v: number[]) => { const t = Math.hypot(...v); return v.map((c) => c / t); };
const tinta = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

export class Pintor {
  private tela = document.createElement("canvas");
  private gl: WebGL2RenderingContext;
  private corpo: Programa;
  private chao: Programa;
  private vazio: WebGLVertexArrayObject;
  private pecas = new Map<string, Peca>();
  private bufferDeSombras = new Float32Array(MAX_SOMBRAS * 4);
  perdido = false;

  constructor() {
    const gl = this.tela.getContext("webgl2", { alpha: true, antialias: true, depth: true, premultipliedAlpha: true });
    if (!gl) throw new Error("WebGL 2 indisponível");
    this.gl = gl;
    this.corpo = this.compilar(VERTICE, COR);
    this.chao = this.compilar(CHAO_VERTICE, CHAO_COR);
    this.vazio = gl.createVertexArray()!;
    this.tela.addEventListener("webglcontextlost", () => { this.perdido = true; });
  }

  private compilar(vertice: string, cor: string): Programa {
    const gl = this.gl, programa = gl.createProgram()!;
    for (const [tipo, fonte] of [[gl.VERTEX_SHADER, vertice], [gl.FRAGMENT_SHADER, cor]] as const) {
      const s = gl.createShader(tipo)!;
      gl.shaderSource(s, fonte);
      gl.compileShader(s);
      gl.attachShader(programa, s);
    }
    gl.linkProgram(programa);
    if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) throw new Error("O shader não compilou");
    const u: Programa["u"] = {};
    const total = gl.getProgramParameter(programa, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < total; i++) {
      const nome = gl.getActiveUniform(programa, i)!.name;
      u[nome.replace("[0]", "")] = gl.getUniformLocation(programa, nome);
    }
    return { programa, u };
  }

  /** Molho e queijo mudam de forma; guarda só a última versão de cada um, além da assentada. */
  private peca(forma: string, estado: number): Peca {
    const passo = Math.round(estado * 48) / 48;
    const chave = passo === 1 ? forma : `${forma}:movendo`;
    const atual = this.pecas.get(chave) as (Peca & { passo?: number }) | undefined;
    if (atual && (passo === 1 || atual.passo === passo)) return atual;
    if (atual) this.apagar(atual);
    const nova = Object.assign(this.enviar(forma, passo), { passo });
    this.pecas.set(chave, nova);
    return nova;
  }

  private apagar(p: Peca) {
    p.memoria.forEach((b) => this.gl.deleteBuffer(b));
    this.gl.deleteVertexArray(p.faces);
    this.gl.deleteVertexArray(p.casca);
  }

  private enviar(forma: string, estado: number): Peca {
    const gl = this.gl, g = criarForma(forma, estado);
    const faces = gl.createVertexArray()!, casca = gl.createVertexArray()!;
    const [b1, b2, b3] = [gl.createBuffer()!, gl.createBuffer()!, gl.createBuffer()!];
    gl.bindVertexArray(faces);
    gl.bindBuffer(gl.ARRAY_BUFFER, b1);
    gl.bufferData(gl.ARRAY_BUFFER, g.faces, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, BYTES_POR_VERTICE, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, BYTES_POR_VERTICE, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, BYTES_POR_VERTICE, 24);
    gl.bindVertexArray(casca);
    gl.bindBuffer(gl.ARRAY_BUFFER, b2);
    gl.bufferData(gl.ARRAY_BUFFER, g.casca, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b3);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { faces, totalFaces: g.totalFaces, casca, totalIndices: g.indices.length, folha: g.folha, memoria: [b1, b2, b3] };
  }

  /** Deixa as formas prontas antes da hora, para a primeira aparição não engasgar. */
  aquecer(formas: string[]) {
    for (const forma of formas) this.peca(forma, 1);
  }

  pintar(destino: CanvasRenderingContext2D, vista: Vista, objetos: Objeto[], chao: Sombra[], corDoChao = "#1c0a03") {
    const gl = this.gl;
    const L = Math.round(vista.largura), A = Math.round(vista.altura);
    if (this.tela.width < L) this.tela.width = L;
    if (this.tela.height < A) this.tela.height = A;
    const e = (vista.elevacao * Math.PI) / 180;
    const [senA, cosA, senE, cosE] = [Math.sin(AZIMUTE), Math.cos(AZIMUTE), Math.sin(e), Math.cos(e)];
    const direita = [senA, -cosA, 0], baixo = [cosA * senE, senA * senE, -cosE], olho = [cosA * cosE, senA * cosE, senE];
    const luz = unitario([0, 1, 2].map((i) => -0.62 * direita[i] + 0.28 * olho[i] + (i === 2 ? 0.72 : 0)));
    const meio = unitario(luz.map((v, i) => v + olho[i]));

    gl.viewport(0, 0, L, A);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, L, A);
    gl.clearColor(0, 0, 0, 0);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const camera = (p: Programa) => {
      gl.useProgram(p.programa);
      gl.uniform3fv(p.u.uDireita, direita);
      gl.uniform3fv(p.u.uBaixo, baixo);
      gl.uniform4f(p.u.uTela, vista.x, vista.y, 2 / L, 2 / A);
      gl.uniform1f(p.u.uEscala, vista.escala);
    };

    camera(this.chao);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.vazio);
    gl.uniform3fv(this.chao.u.uTinta, tinta(corDoChao));
    for (const s of chao) {
      if (s.forca <= 0.005) continue;
      gl.uniform4f(this.chao.u.uSombra, s.x, s.y, s.raio, s.forca);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    camera(this.corpo);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.frontFace(gl.CW); // a câmera isométrica espelha o mundo, então o sentido das faces se inverte
    const u = this.corpo.u;
    gl.uniform3fv(u.uOlho, olho);
    gl.uniform3fv(u.uLuz, luz);
    gl.uniform3fv(u.uMeio, meio);
    for (const o of objetos) {
      const p = this.peca(o.forma, o.estado);
      gl.uniformMatrix3fv(u.uGiro, false, o.giro);
      gl.uniform3f(u.uLugar, o.x, o.y, o.z);
      gl.uniform3f(u.uTamanho, o.largo, o.largo, o.alto);
      gl.uniform1f(u.uNivel, o.nivel);
      if (!p.folha) {
        gl.enable(gl.CULL_FACE);
        gl.cullFace(gl.FRONT);
        gl.uniform1f(u.uTraco, Math.max(1, vista.escala * 0.55));
        gl.uniform3fv(u.uTinta, tinta(o.contorno));
        gl.bindVertexArray(p.casca);
        gl.drawElements(gl.TRIANGLES, p.totalIndices, gl.UNSIGNED_INT, 0);
        gl.cullFace(gl.BACK);
      } else gl.disable(gl.CULL_FACE);
      this.bufferDeSombras.fill(0);
      o.sombras.slice(0, MAX_SOMBRAS).forEach((s, i) => this.bufferDeSombras.set([s.x, s.y, s.raio, s.forca], i * 4));
      gl.uniform4fv(u.uSombras, this.bufferDeSombras);
      gl.uniform1f(u.uTraco, 0);
      gl.uniform1f(u.uBrilho, brilhoDe(o.forma));
      gl.uniform1f(u.uFolha, p.folha ? 1 : 0);
      gl.bindVertexArray(p.faces);
      gl.drawArrays(gl.TRIANGLES, 0, p.totalFaces);
    }
    gl.bindVertexArray(null);

    destino.clearRect(0, 0, L, A);
    destino.drawImage(this.tela, 0, this.tela.height - A, L, A, 0, 0, L, A);
  }
}

let unico: Pintor | null | undefined;
/** O pintor da página, ou `null` se o aparelho não tiver WebGL 2. */
export function pegarPintor(): Pintor | null {
  if (unico === undefined) {
    try {
      unico = new Pintor();
    } catch {
      unico = null;
    }
  }
  return unico;
}
