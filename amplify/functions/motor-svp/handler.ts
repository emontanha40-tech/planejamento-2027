/**
 * Motor SVP — diretor de arte do Estúdio do app.
 * Recebe a conversa e o layout do rascunho; devolve resposta em português, ações para o rascunho,
 * ícone SVG (quando pedido) e imagem gerada pelo Flux Pro (fal.ai) quando pedido.
 */
import { SecretsManagerClient, GetSecretValueCommand, CreateSecretCommand, PutSecretValueCommand, DescribeSecretCommand } from '@aws-sdk/client-secrets-manager';

type Msg = { papel: 'eu' | 'svp'; texto: string };
type Entrada = { identity?: { groups?: string[]; claims?: { 'cognito:groups'?: string[] } }; arguments: { mensagens?: unknown; layout?: unknown; blocos?: unknown; acao?: string; anthropic?: string; fal?: string } };

const sm = new SecretsManagerClient();
const COFRE = 'planejamento-2027/motor-svp';
let CHAVES: { anthropic?: string; fal?: string } | null = null;
async function chaves() {
  if (CHAVES?.anthropic) return CHAVES;
  try { const r = await sm.send(new GetSecretValueCommand({ SecretId: COFRE })); CHAVES = JSON.parse(r.SecretString || '{}'); } catch { CHAVES = {}; }
  return CHAVES!;
}
/** Grava as chaves (só o grupo DEV chega aqui). Nunca devolve as chaves ao app. */
async function gravar(anthropic?: string, fal?: string) {
  const atual = await chaves();
  const novo = { anthropic: (anthropic || '').trim() || atual.anthropic, fal: (fal || '').trim() || atual.fal };
  if (!novo.anthropic || !/^sk-ant-/.test(novo.anthropic)) throw new Error('Chave da Anthropic inválida (começa com sk-ant-).');
  const existe = await sm.send(new DescribeSecretCommand({ SecretId: COFRE })).then(() => true, () => false);
  if (existe) await sm.send(new PutSecretValueCommand({ SecretId: COFRE, SecretString: JSON.stringify(novo) }));
  else await sm.send(new CreateSecretCommand({ Name: COFRE, SecretString: JSON.stringify(novo), Description: 'Chaves do Motor SVP (Anthropic e fal.ai).' }));
  CHAVES = novo;
}

const js = (v: unknown) => { if (typeof v !== 'string') return v; try { return JSON.parse(v); } catch { return v; } };

const SISTEMA = `Você é o MOTOR SVP (Studio Visual Pro), diretor de arte e designer de interface do app "Planejamento 2027" do Pr. Eduardo Montanha (Igreja Adventista, Distrito de Ivaiporã, ANP).
Fale sempre em português do Brasil, curto e direto. Regra de ouro do usuário: "bateu o olho, entendeu, executou" — visual limpo, fino, sofisticado, sem elementos redundantes; nada chapado ou básico.

Você edita o RASCUNHO do painel do app (o app real só muda quando o pastor toca em Publicar). Responda SEMPRE e SOMENTE com um JSON válido, sem texto fora dele, neste formato:
{"resposta": "texto curto para o pastor",
 "acoes": [ ... zero ou mais ações ... ],
 "icone": null ou {"nome": "nome curto", "svg": "<path .../>..."},
 "imagem": null ou {"prompt": "prompt em inglês para o gerador", "formato": "quadrado" | "paisagem" | "retrato"}}

Ações possíveis (use os ids exatos dos blocos informados):
- {"tipo":"tema","c":"#hex cor principal","a":"#hex destaque","f":"Archivo Black|Montserrat|Poppins|Playfair Display|Bebas Neue","r": número de 4 a 28 (cantos)}  (mande só os campos que mudam)
- {"tipo":"renomear","id":"...","nome":"..."}
- {"tipo":"tamanho","id":"...","t":"cheio"|"meio"}
- {"tipo":"ocultar","id":"...","oculto":true|false}
- {"tipo":"cor_icone","id":"...","cor":"#hex"}
- {"tipo":"ordem","ids":["id1","id2",...]}  (lista completa na nova ordem)
- {"tipo":"novo_bloco","bloco":"link"|"nota","nome":"...","url":"...","txt":"..."}
- {"tipo":"icone_no_bloco","id":"..."}  (aplica o "icone" desta resposta no bloco indicado)

Ícones: desenhe para viewBox 0 0 24 24, traço (stroke) de 1.6 a 2, sem preenchimento, estilo linha fina e elegante, cantos arredondados, no máximo 6 elementos. Use somente <path>, <circle>, <rect>, <line>, <polyline>, <polygon>, <ellipse>. Não inclua a tag <svg>, cores, stroke nem fill (o app aplica).
Imagens: só gere quando pedirem imagem, foto, banner ou fundo. O prompt deve pedir fundo/elementos SEM letras, logos, QR Code ou rostos de pessoas reais, deixando área livre para texto; respeite a iconografia adventista.
Se o pedido for ambíguo, faça a melhor escolha de design e diga em uma linha o que fez. Nunca invente que algo foi publicado.`;

async function claude(mensagens: Msg[], layout: unknown, blocos: unknown) {
  const contexto = `Blocos do painel (id e nome atual): ${JSON.stringify(blocos)}\nRascunho atual: ${JSON.stringify(layout)}`;
  const msgs = mensagens.slice(-12).map((m, i, L) => ({
    role: m.papel === 'eu' ? 'user' : 'assistant',
    content: i === L.length - 1 && m.papel === 'eu' ? `${contexto}\n\nPedido: ${m.texto}` : m.texto,
  }));
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': (await chaves()).anthropic!, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: process.env.SVP_MODELO, max_tokens: 2000, system: SISTEMA, messages: msgs }),
  });
  if (!r.ok) throw new Error(`IA indisponível (${r.status})`);
  const d: any = await r.json();
  const txt = (d.content || []).map((c: any) => c.text || '').join('');
  const ini = txt.indexOf('{'), fim = txt.lastIndexOf('}');
  try { return JSON.parse(txt.slice(ini, fim + 1)); } catch { return { resposta: txt.trim() || 'Não entendi, pode repetir?', acoes: [] }; }
}

async function flux(prompt: string, formato: string) {
  const tamanho = formato === 'paisagem' ? 'landscape_16_9' : formato === 'retrato' ? 'portrait_16_9' : 'square_hd';
  const r = await fetch('https://fal.run/fal-ai/flux-pro/v1.1', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Key ${(await chaves()).fal}` },
    body: JSON.stringify({ prompt, image_size: tamanho, num_images: 1, safety_tolerance: '2' }),
  });
  if (!r.ok) throw new Error(`Gerador de imagem indisponível (${r.status})`);
  const d: any = await r.json();
  return d.images?.[0]?.url || null;
}

export const handler = async (event: Entrada) => {
  const { acao } = event.arguments;
  if (acao === 'status') { const k = await chaves(); return JSON.stringify({ ligado: !!k.anthropic, imagens: !!k.fal }); }
  if (acao === 'chaves') {
    const grupos = event.identity?.groups || event.identity?.claims?.['cognito:groups'];
    if (!Array.isArray(grupos) || !grupos.includes('DEV')) throw new Error('A configuração do motor requer acesso DEV.');
    await gravar(event.arguments.anthropic, event.arguments.fal); const k = await chaves(); return JSON.stringify({ ligado: !!k.anthropic, imagens: !!k.fal }); }
  if (!(await chaves()).anthropic) return JSON.stringify({ semChave: true });
  const mensagens = (js(event.arguments.mensagens) as Msg[]) || [];
  const saida: any = await claude(mensagens, js(event.arguments.layout), js(event.arguments.blocos));
  saida.acoes = Array.isArray(saida.acoes) ? saida.acoes : [];
  if (saida.imagem?.prompt && !(await chaves()).fal) saida.imagem.erro = 'Gerador de imagens ainda sem chave (fal.ai).';
  else if (saida.imagem?.prompt) {
    try { saida.imagem.url = await flux(saida.imagem.prompt, saida.imagem.formato); }
    catch (e: any) { saida.imagem.erro = e.message; }
  }
  return JSON.stringify(saida);
};
