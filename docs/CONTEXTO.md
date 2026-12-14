# 4burgers: contexto da conversa

Atualizado em 12/12/2026. Serve para retomar o projeto em outra conversa ou depois de um tempo parado.
O que o site **deve ser** está em [SPEC.md](SPEC.md). Aqui fica o resto: como chegamos até aqui, o porquê das escolhas, o que falta e as ideias.

## Para retomar

1. Leia este arquivo e depois o [SPEC.md](SPEC.md).
2. Rode `npx astro dev --port 4400` e abra http://localhost:4400. A porta 4321, padrão do Astro, costuma estar ocupada por outro projeto neste computador.
3. Antes de enviar mudanças, rode `npm test` e `npm run build`.

Frase pronta para começar uma conversa nova:

> Leia docs/CONTEXTO.md e docs/SPEC.md e continue o projeto pela próxima etapa pendente.

## Onde estamos

| Etapa | Situação |
|---|---|
| 1. Base | pronta |
| 2. Motor 3D | pronta |
| 3. Abertura | pronta |
| 4. Cards | pronta |
| 5. Sacola e WhatsApp | pronta |
| 6. Monte o seu | pronta |
| **7. Acabamento** | **próxima, ainda não começou** |
| 8. Publicação | falta |

Os commits até aqui: `a52cec7` (abertura 3D e cardápio) e `65d0bbe` (sacola e "Monte o seu"). Os dois estão no `main` do GitHub.

**O que a etapa 7 inclui:** ícone da aba, imagem que aparece ao compartilhar o link, página 404, `vercel.json` com os cabeçalhos de segurança, README e nota de 90 ou mais no Lighthouse.

**O que ainda não foi testado:** celular de verdade. Só o tamanho da tela foi simulado. Dá para testar pelo link da Vercel, depois da etapa 8.

## Como a ideia cresceu

1. Começou como uma figura: um hambúrguer isométrico que cai em pedaços numa mesa de madeira, feito com a skill `anatomy`. O original continua em `hamburguer-isometrico/`.
2. Virou a abertura de um site de hamburgueria: rolar a página faz o hambúrguer cair, e depois vem o cardápio em cards com hambúrgueres 3D que giram.
3. A entrevista da skill `criar-site-sensato` definiu nome, preços, unidades e visual. Dela saiu a especificação, aprovada antes do código.
4. No teste da etapa 1, o hambúrguer parado parecia uma imagem. Por isso as etapas 2, 3 e 4 foram feitas juntas, com giro contínuo e arraste.
5. Surgiu o "Monte o seu": a pessoa escolhe os ingredientes e vê o hambúrguer se montar com a mesma animação da abertura.

## Decisões do autor, com o motivo

- **O Ultra Smash tem duas carnes finas** e custa R$ 24,00, menos que o X-Bacon. É de propósito.
- **O número de WhatsApp é fictício.** O botão abre a conversa sem destinatário, para nenhum desconhecido receber pedido de teste.
- **O pedido precisa dizer em qual unidade a pessoa vai retirar.**
- **"Monte o seu" sem página própria.** O clique no card desce a tela e abre a área ali mesmo.
- **Preços da tabela A** para os ingredientes, calculados a partir do X-Salada. Montar sai R$ 2,00 mais caro que o item pronto (R$ 5,00 no Hambúrguer), e assim o cardápio continua valendo a pena.
- **Nada pode parecer parado.** O que é 3D gira sozinho e responde ao arraste.

Escolhas feitas durante a programação, que podem mudar sem problema:

- No máximo 10 ingredientes por hambúrguer montado.
- A barra da sacola some na abertura, porque cobria o botão "Ver cardápio".
- Tocar num ingrediente enquanto o hambúrguer vai para a sacola já começa o próximo.

## Onde fica cada coisa

| Para mexer em | Abra |
|---|---|
| Preços, itens, ingredientes, unidades e horários | `src/dados/loja.ts` |
| Regras da sacola e texto da mensagem | `src/lib/sacola.ts`, com testes em `testes/sacola.test.ts` |
| Cores, fontes e estilos | `src/estilos/global.css` |
| Animação da abertura | `src/scripts/abertura.ts` |
| Giro dos cards | `src/scripts/cards.ts` |
| Montagem do hambúrguer | `src/scripts/montador.ts` |
| Sacola na tela | `src/scripts/sacola.ts` |
| Formas 3D dos ingredientes | `src/motor/malhas.ts` |
| Altura e ordem das camadas | `src/motor/pilha.ts` |
| Desenho na placa de vídeo | `src/motor/pintor.ts` |

## Armadilhas já conhecidas

- **Não rode `npm audit fix --force`.** Ele rebaixa o Astro para uma versão antiga. Os 4 avisos moderados vistos até agora são de ferramentas usadas só na hora de gerar o site.
- **Ingrediente novo mexe em quatro arquivos:** `loja.ts` (nome e preço), `malhas.ts` (forma), `pilha.ts` (altura) e, se quiser brilho próprio, `pintor.ts`.
- **A condição que liga a animação está em três lugares** e precisa ser igual: `global.css`, `Abertura.astro` e `abertura.ts`.
- **Nada de script ou estilo dentro do HTML.** O site foi feito para aceitar uma política de segurança (CSP) rígida, que entra na etapa 7.
- **Malha custa caro para criar.** O molho e o queijo mudam de forma enquanto assentam, então qualquer conta a mais em `malhas.ts` aparece como engasgo, principalmente no celular.

## Ideias

Nenhuma destas foi pedida nem aprovada. São sugestões para avaliar depois da publicação; a escolhida entra primeiro no SPEC.md.

- **Começar de uma receita pronta:** um botão "Mudar ingredientes" no card do X-Bacon, por exemplo, abre o montador com ele já montado.
- **Compartilhar o hambúrguer montado** por um link que abre a mesma receita.
- **Repetir o último pedido** com um toque.
- **Nome para o hambúrguer montado**, que aparece na sacola e na mensagem.
- **Contar no README como o 3D foi feito.** A seção "como é feito" ficou fora do site, mas para recrutadores o README é um bom lugar.

Fora do escopo por decisão: entrega, login, pagamento online, painel administrativo, depoimentos, avaliações, chatbot, outros idiomas e tema escuro.
