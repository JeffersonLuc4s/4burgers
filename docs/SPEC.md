# 4burgers: especificação do site

Status: **aprovada em 12/12/2026** · Versão 4 (ver seção 9)

Mudança no meio do caminho: parar, perguntar e atualizar este arquivo.

## 1. Problema e objetivo

- **Tipo:** projeto de portfólio. A 4burgers é uma hamburgueria fictícia de Fortaleza.
- **Problema simulado:** a loja depende só do iFood e do Instagram e não tem cardápio próprio.
- **Objetivo da página:** a pessoa vê o cardápio, monta o pedido e o envia pelo WhatsApp.
- **Deu certo quando:** alguém que nunca viu o site consegue montar um pedido de 2 itens e chegar ao WhatsApp com a mensagem correta em menos de 1 minuto, no celular.
- **Público:** quem quer pedir um hambúrguer pelo celular e recrutadores que avaliam o portfólio.
- **Manutenção:** o próprio autor, editando um arquivo de dados.

## 2. Escopo

Uma página única, nesta ordem.

| # | Parte | Prioridade |
|---|---|---|
| 1 | **Abertura:** a rolagem faz o X-Salada cair parte por parte na mesa | Alta |
| 2 | **Cardápio:** 4 cards com hambúrguer 3D que gira | Alta |
| 3 | **Sacola:** quantidade, observação, unidade de retirada e total | Alta |
| 4 | **Botão do WhatsApp** com o pedido escrito | Alta |
| 5 | **Monte o seu:** área que abre dentro do cardápio, em que a pessoa monta o dela e vê cada parte cair na mesa | Alta |
| 6 | **Unidades:** Papicu, Aldeota e Meireles, com horário | Média |
| 7 | **Rodapé** com o aviso de projeto fictício | Média |
| 8 | Imagem de compartilhamento, ícone da aba e página 404 | Média |

**Fora do escopo:** entrega, login, pagamento online, painel administrativo, depoimentos, avaliações, chatbot, outros idiomas, tema escuro e seção "como é feito".

### 2.1 Abertura

- A cena fica presa na tela enquanto a pessoa rola. A posição da rolagem é o tempo da animação: descer faz as partes caírem, subir faz elas voltarem.
- Ao abrir, antes de rolar, já aparecem o nome, a mesa e o pão de baixo suspenso no ar, para a tela não parecer vazia.
- O nome de cada ingrediente aparece grande enquanto ele cai: pão, molho, tomate, alface, queijo, carne, pão.
- As partes giram no ar mesmo com a rolagem parada. O hambúrguer pronto gira devagar, e dá para girá-lo arrastando para os lados.
- No final, o hambúrguer completo fica identificado como X-Salada, com o preço, e a página segue para o cardápio.
- O link "Ver cardápio" fica visível desde o início, para quem não quer esperar.
- Com "reduzir movimento" ativado no sistema, o hambúrguer aparece pronto e a página rola normalmente.

### 2.2 Cardápio

| Item | Preço | Camadas, de baixo para cima |
|---|---|---|
| **X-Salada** | R$ 24,00 | pão, molho, tomate, alface, queijo, carne, pão |
| **X-Bacon** | R$ 25,00 | pão, molho, carne, queijo, bacon, pão |
| **Hambúrguer** | R$ 20,00 | pão, molho, carne, queijo, picles, pão |
| **Ultra Smash** | R$ 24,00 | pão, molho, carne fina, queijo, carne fina, queijo, cebola, picles, pão |

- Cada card tem: hambúrguer 3D, nome, ingredientes, preço e botão "Adicionar".
- O hambúrguer gira sozinho, devagar. Arrastar para os lados gira com o dedo ou o mouse; as setas do teclado fazem o mesmo.
- Arrastar para cima ou para baixo em cima do card continua rolando a página no celular.
- Só gira o que está visível na tela, para poupar bateria.

### 2.3 Sacola (carrinho)

- Uma barra com quantidade de itens e total aparece depois do primeiro item.
- No carrinho dá para: mudar a quantidade, remover, escrever uma observação por item e escolher a unidade de retirada.
- O pedido fica salvo no navegador da pessoa e continua lá se ela recarregar a página.

### 2.4 Monte o seu

Um card largo logo depois dos quatro. Ao clicar nele, a página desce e uma área de montagem se abre ali mesmo. O link "Monte o seu", no topo, faz o mesmo.

**Como funciona**

1. A mesa abre com o pão de baixo, e o pão de cima fica girando no ar, esperando.
2. Cada clique em um ingrediente faz ele cair na pilha, com a mesma animação da abertura. Ele cai por cima do último, então a ordem é a pessoa quem escolhe.
3. O preço é somado na hora, com a lista do que já entrou.
4. Dá para tirar qualquer ingrediente: ele sai da pilha, e os de cima descem. Também há "Recomeçar".
5. "Adicionar à sacola" faz o pão de cima cair e fechar o hambúrguer, que entra na sacola junto com os itens do cardápio.
6. O hambúrguer pode ser girado arrastando, como nos outros lugares. A câmera se afasta conforme a pilha cresce.

**Preços dos ingredientes**

O X-Salada (R$ 24,00) é a referência: montar um igual sai por R$ 26,00.

| Ingrediente | Preço |
|---|---|
| Pão (sempre incluído, com montagem e embalagem) | R$ 8,00 |
| Carne | R$ 12,00 |
| Carne smash | R$ 5,00 |
| Bacon | R$ 3,00 |
| Queijo | R$ 2,00 |
| Ketchup ou molho de alho (cada) | R$ 2,00 |
| Alface, tomate, cebola ou picles (cada) | R$ 1,00 |

Quanto custa montar igual ao cardápio:

| Receita | No cardápio | Montado |
|---|---|---|
| X-Salada | R$ 24,00 | R$ 26,00 |
| X-Bacon | R$ 25,00 | R$ 27,00 |
| Hambúrguer | R$ 20,00 | R$ 25,00 |
| Ultra Smash | R$ 24,00 | R$ 26,00 |

Montar sai R$ 2,00 mais caro que o item pronto, ou R$ 5,00 no caso do Hambúrguer. Assim o cardápio continua valendo a pena, e os extras não ficam baratos demais.

**Regras**

- Até 10 ingredientes além do pão, repetidos ou não. Precisa de pelo menos 1 para ir à sacola.
- Com "reduzir movimento", os ingredientes aparecem no lugar, sem cair. Sem WebGL, a lista e o preço funcionam normalmente, sem o desenho.
- Na sacola, aparece como "Hambúrguer montado", com a lista dos ingredientes. Quantidade e observação valem como nos outros itens.

## 3. Regras e conteúdo

### Regras do pedido

1. Quantidade de 1 a 20 por linha. Diminuir a partir de 1 remove o item.
2. Adicionar de novo o mesmo item soma na linha que ainda não tem observação. Itens com observação ficam em linhas separadas.
3. A observação tem até 80 caracteres e vira uma linha só.
4. Só há retirada. A unidade é obrigatória: sem ela, o botão avisa o que falta e leva a pessoa até a escolha.
5. Valores são calculados em centavos e mostrados como `R$ 24,00`.
6. O preço sempre vem do arquivo de dados, nunca do que está salvo no navegador.
7. Se o que está salvo estiver corrompido ou tiver um item que não existe mais, ele é descartado sem quebrar a página.

### Mensagem do WhatsApp

```
Olá, 4burgers! Quero fazer um pedido.

2x X-Salada: R$ 48,00
   Obs.: sem tomate
1x Ultra Smash: R$ 24,00
1x Hambúrguer montado: R$ 27,00
   Pão, molho de alho, carne, queijo, bacon

Total: R$ 99,00
Retirada: unidade Papicu
```

- O número mostrado no site é **(85) 90000-0000**, obviamente falso.
- O botão abre o WhatsApp **sem destinatário**, com a mensagem pronta. Assim nenhum desconhecido recebe pedidos de teste.

### Unidades (tudo fictício)

| Unidade | Endereço | Horário |
|---|---|---|
| Papicu | Rua Fictícia, 100 | terça a domingo, 18h às 23h30 |
| Aldeota | Rua Fictícia, 200 | terça a domingo, 18h às 23h30 |
| Meireles | Rua Fictícia, 300 | terça a domingo, 18h às 23h30 |

Sem mapa e sem link de rota, porque os endereços não existem. O pedido não é bloqueado fora do horário.

### Textos e privacidade

- Textos diretos e curtos, em português do Brasil.
- Rodapé: "Projeto de portfólio. A loja, os endereços, os preços e o telefone são fictícios."
- O site não coleta dados pessoais, não usa cookies e não tem rastreadores. O carrinho fica só no aparelho da pessoa.
- Nada de depoimentos, números de clientes, notas ou selos inventados.
- Nenhum dado estruturado de "negócio local" para o Google, já que a loja não existe.

## 4. Decisões técnicas

| Decisão | Motivo |
|---|---|
| **Astro 7 + Tailwind CSS 4**, site estático, na raiz deste repositório | Sem servidor e sem banco: menos superfície de ataque, rápido e de graça |
| **TypeScript sem framework** (nada de React) | Só a cena 3D e o carrinho precisam de JavaScript |
| **O motor do `hamburguer-isometrico/burger.mjs` vira a base** da abertura e dos cards | Mesmo estilo nos dois lugares, e o X-Salada é literalmente o mesmo modelo |
| **Desenho em canvas com WebGL** (placa de vídeo), sem biblioteca, em vez de SVG refeito a cada quadro | Há até 5 hambúrgueres na página, todos girando. Medi de 6 a 10 ms por quadro no SVG, no computador, e isso é pesado demais para celular. Sem WebGL, aparecem fotos paradas |
| **A mesa é uma imagem SVG fixa**, gerada uma vez e salva no repositório | Não se move, então não custa nada por quadro. O site não depende da skill instalada |
| **Cardápio, preços e unidades em um único arquivo de dados** | Mudar um preço é editar uma linha |
| **Fontes hospedadas no próprio site** | Sem chamadas ao Google Fonts |

- **Camadas novas para modelar:** bacon, carne smash fina de borda irregular, anéis de cebola e picles.
- **Sem JavaScript:** cardápio, preços e unidades continuam legíveis, com uma imagem parada do hambúrguer na abertura.
- **Testes automáticos** (`node --test`): soma, regras do carrinho, mensagem do WhatsApp e leitura do carrinho salvo.
- **Node:** 22.23.4 ou mais novo, exigência do Astro 7. A máquina tem 24.16.

## 5. Guia visual

**Ideia:** azulejo de lanchonete brasileira. **Personalidade:** direta, divertida, caprichada.

### Cores

| Nome | Código | Uso |
|---|---|---|
| Verde-água | `#CFE5DC` | fundo da página |
| Azulejo claro | `#E6F2EC` | fundo dos cards e do carrinho |
| Verde-escuro | `#12352C` | textos e faixa das unidades |
| Verde-médio | `#2F5C4E` | textos de apoio e linhas |
| Ketchup | `#C8321F` | botões (com texto branco) e títulos grandes |
| Ketchup escuro | `#A82413` | textos pequenos em vermelho |
| Mostarda | `#F2B233` | detalhe, só sobre o verde-escuro |

Contraste medido: texto principal 10,1:1; texto de apoio 5,8:1; branco no botão 5,3:1; ketchup escuro 5,4:1. O ketchup puro sobre o verde-água dá 4,0:1, por isso só serve para letras grandes.

### Tipografia

- **Bowlby One:** nome da marca, nomes dos hambúrgueres e ingredientes da abertura. Grossa, com cara de letreiro.
- **Hanken Grotesk:** todo o resto. Preços com números de largura fixa.

### Formas

- Linhas finas de rejunte formando azulejos, só no fundo da abertura e dos cards.
- Cantos retos ou quase retos (até 4 px), como azulejo. Sem sombras difusas e sem degradês.
- Espaçamentos em múltiplos de 8 px. Largura máxima do conteúdo: 1200 px.
- Cardápio em 1 coluna no celular, 2 no tablet e 4 no computador.
- **Logo:** "4burgers" em Bowlby One, com o 4 em vermelho. O ícone da aba é o 4.
- Um único movimento de destaque, a queda. O resto da página fica quieto.

### Acessibilidade

- Tudo funciona pelo teclado, com foco visível.
- Áreas de toque de pelo menos 44 px.
- Mudanças no carrinho são anunciadas a leitores de tela.
- "Reduzir movimento" desliga a queda e o giro automático.

## 6. Segurança

- Nenhuma chave, token ou senha no projeto. `.env` no `.gitignore` mesmo assim.
- Cabeçalhos no `vercel.json`: Content-Security-Policy só com arquivos do próprio site (sem script inline), `frame-ancestors 'none'`, X-Content-Type-Options, Referrer-Policy e Permissions-Policy. HTTPS automático da Vercel.
- O texto da observação é tratado só como texto, nunca como HTML, e codificado antes de entrar no link do WhatsApp.
- O que vem do navegador (`localStorage`) é validado antes de ser usado.
- Links externos com `rel="noopener noreferrer"`.
- Nenhum script de terceiros. Dependências mínimas e `npm audit` sem falhas altas ou críticas.

## 7. Suposições em aberto

Decidi estes pontos sem resposta direta. Aprovar a especificação é aprovar esta lista.

1. Sem prazo e sem domínio pago; endereço grátis `.vercel.app`.
2. Repositório público no GitHub.
3. WhatsApp sem destinatário, com o número falso só como texto.
4. As 3 unidades têm o mesmo horário, e os endereços são "Rua Fictícia".
5. O pedido pode ser montado a qualquer hora, mesmo com a loja "fechada".
6. O Ultra Smash, com 2 carnes, custa R$ 24,00, menos que o X-Bacon. Mantive como você passou.
7. "Hambúrguer normal" aparece no cardápio como "Hambúrguer".
8. O nome dos ingredientes aparece durante a queda (ideia minha).
9. A pasta `hamburguer-isometrico/` continua no repositório, como a figura original.

## 8. Plano de implementação

Uma etapa por vez, com teste no final de cada uma.

| Etapa | O que entra | Pronto quando |
|---|---|---|
| **1. Base** | Projeto Astro, cores, fontes, arquivo de dados e página com todo o conteúdo, ainda sem 3D e sem carrinho | A página mostra os 4 itens, preços e unidades em 375, 768 e 1440 px, sem rolagem lateral |
| **2. Motor 3D** | Modelo em canvas e as camadas novas: bacon, smash, cebola e picles | Os 4 hambúrgueres aparecem com as camadas na ordem da seção 2.2, e o X-Salada é igual ao original |
| **3. Abertura** | Cena presa, controlada pela rolagem | Descer monta e subir desmonta, sem saltos. "Reduzir movimento" mostra tudo pronto |
| **4. Cards** | Giro automático, arrastar e teclado | Os 4 giram. No celular, arrastar para o lado gira e para cima rola a página |
| **5. Carrinho e WhatsApp** | Regras da seção 3 e testes automáticos | `npm test` passa, e a mensagem sai igual ao modelo |
| **6. Monte o seu** | Card e área de montagem, molho de alho em 3D, queda a cada clique e soma dos preços | Montar um X-Salada dá o valor da tabela 2.4, tirar um ingrediente do meio faz os de cima descerem, e o montado chega certo na mensagem |
| **7. Acabamento** | Imagem de compartilhamento, ícone, 404, cabeçalhos de segurança e README | Lighthouse de 90 ou mais nas 4 categorias e `npm audit` limpo |
| **8. Publicação** | Checklist final e passo a passo do GitHub e da Vercel | O site abre no endereço `.vercel.app`, com os cabeçalhos ativos |

## 9. Mudanças depois da aprovação

- **12/12/2026, versão 2:** no teste da etapa 1, o autor estranhou o hambúrguer parado. As etapas 2, 3 e 4 foram feitas juntas, e a abertura ganhou giro contínuo e arraste.
- **12/12/2026, versão 3:** o autor pediu que a pessoa possa montar o próprio hambúrguer, com preço por ingrediente e a mesma animação da abertura. A área abre dentro do cardápio, sem página separada, e entrou como etapa 6, depois da sacola.
- **14/12/2026, versão 4:** o Hambúrguer ganhou queijo e picles e passou de R$ 22,00 para R$ 20,00. Os preços dos ingredientes não mudaram, então montar um igual agora custa R$ 25,00.
