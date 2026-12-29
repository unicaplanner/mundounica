# Mundo da Unica — Hub

Casca do "Mundo da Unica": tela de login + menu que lista as ferramentas da
Unica Planner. Módulos ativos:

- **Central de Produção** — link pro sistema existente (que continua com seu
  próprio login separado, sem nenhuma alteração).
- **Financeiro** (`/financeiro`) — módulo interno, mesmo login do Mundo da
  Unica. Fase 1: precificador — custo de cada produto (ficha técnica de
  materiais, impressão, kits, custo por variante), registro de compras que
  atualiza o custo dos materiais, custos fixos e despesas por venda, markup,
  análise de lucro por variante e simulador de preço. Cadastro rápido: vendas
  dos últimos 12 meses por variante (tabela `VendaMensal`, puxada junto com o
  catálogo), lista ordenada pelos mais vendidos com % das vendas já com custo,
  classificação em lote, tipo "Não contar" (brindes) e modelo de ficha
  (copia a composição de um produto pra outros, variante por variante pelo nome).
  Embalagem de envio (`/financeiro/envio`): custo por pedido (caixa, papel de
  seda, mimos, etiqueta, folhas impressas) por tipo de caixa, com o % dos
  pedidos de cada uma; a média ponderada ÷ valor médio do pedido (tabela
  `ResumoMensal`) vira um % que entra nas despesas por venda do markup.
  Materiais têm link de compra. Impressão: só o número de folhas (frente e
  verso), com o custo da impressora mais cara (`impressoraPadrao`). Custos
  fixos em categorias fechadas (`src/lib/financeiro/categorias.ts`). Na tela do
  produto, "Para produzir" junta materiais e impressão (`ProducaoEditor`; papel
  com `Material.impresso` já soma a impressão na mesma quantidade) e o
  simulador mostra a conta completa até o lucro; a embalagem de envio entra
  em R$ por produto (custo médio do pedido ÷ unidades por pedido). Aba
  Materiais: colocar um material em vários produtos por nome de variante.
  Mão de obra: `ConfiguracaoPrecificacao.valorHora` × `minutosProducao` (produto ou
  variante) entra no custo; `TipoEnvio.minutos` = tempo de embalar o pedido.
  Lucro desejado padrão: 20% (vale pro negócio). Precificação por margem de
  contribuição: cada produto contra a meta do seu tipo (`margemProducao`,
  `margemKit`, `margemRevenda`); os fixos são pagos pela soma das margens
  (painel de cobertura na aba Precificação).
  Fase 2 (09/10/2026): fornecedores (`/financeiro/fornecedores`, `src/lib/financeiro/fornecedores.ts`),
  página de cada material com histórico de preço e estoque (`src/lib/financeiro/estoque.ts`:
  contagem + compras − saída pelas vendas), alerta de material que subiu
  (`src/lib/financeiro/alertas.ts`), margem real × prevista no Resultado do mês e
  fluxo de caixa de 90 dias (`/financeiro/caixa`, `src/lib/financeiro/caixa.ts`).

  Regras de precificação (markup divisor, como no Sebrae), tudo em % sobre o
  preço de venda (`src/lib/financeiro/analise.ts`):
  - custos fixos % = custos fixos do mês ÷ faturamento médio do mês (a média
    pode vir das vendas do Shopify, sem frete, cancelados nem pedidos teste)
  - preço sugerido = custo ÷ (1 − (fixos% + despesas% + lucro desejado%))
  - lucro = preço − custo − despesas por venda − parte dos custos fixos
  - impressão: toda folha conta frente e verso (custo da folha = 2 × custo
    por página); custo por página da impressora = (preço ÷ vida útil + tinta/ano +
    manutenção/ano) ÷ páginas por ano

- **Parcerias** (`/marketing/parcerias`, aba dentro do Marketing; os endereços antigos
  `/parcerias/...` redirecionam) — criadoras e influenciadoras, mesmo login.
  Junta os antigos "Leads de criadoras" e "Propostas de UGC" num cadastro só
  (`Criadora`, com `origem` prospecção / proposta / indicação):
  - **Captura relâmpago** (`/marketing/parcerias/nova`): cola o link do perfil e salva
    com data. `/marketing/parcerias/nova?link=...` salva sozinho (Atalho do iPhone no
    botão Compartilhar; o passo a passo está na tela).
  - **Triagem** (`/marketing/parcerias/triagem`): quadro por status (não revisada → pra
    contatar → contatada → respondeu → em negociação → fechou; não seguiu e
    descartada saem do quadro). Mudar status grava `statusEm` e o histórico.
  - **Ficha** (`/marketing/parcerias/criadoras/[id]`): perfil, gancho pra DM, DM pronta
    a partir dos modelos (`{nome}`, `{gancho}`, `{cupom}`), histórico,
    acordo (presente, permuta, pago, afiliada), cachê pago, autorização de
    anúncio, contato/endereço, **envios** (produtos do catálogo com o custo
    do Financeiro copiado na hora, ou avulsos, + frete e rastreio), **posts
    combinados** (prazo, link, sinalizou #publi) e **resultado** (investido ×
    vendas do cupom).
  - **Propostas** (`/marketing/parcerias/propostas`): cola a DM, o @ e o pedido
    (permuta/pago/valor) saem do texto (`src/lib/parcerias/avaliacao.ts`);
    checklist dos critérios da marca dá a sugestão aprovar / investigar /
    recusar; a decisão move a criadora no funil. Botão "Analisar com o
    Claude" (`src/lib/parcerias/claude.ts`) só aparece com
    `ANTHROPIC_API_KEY` configurada.
  - **Cupons**: vendas por `discount_code` nos pedidos do Shopify (subtotal
    sem frete, sem cancelados nem teste), botão no painel e na ficha.
  - **Formulário de permuta** (Google Forms): o Apps Script da planilha manda
    cada resposta pra `/api/parcerias/formulario?token=PARCERIAS_FORM_TOKEN`
    (rota liberada no `proxy.ts`, protegida pelo token). Acha a criadora pelo
    @, completa só os campos vazios da ficha e marca "fechou"; a resposta
    inteira fica guardada. O código pronto pra colar está em
    `/marketing/parcerias/formulario`.
  - **Campanhas** (ondas de envio) com checklist de tarefas por fase, filtro por
    lote/kit, estimativa de custo e os "combinados com toda criadora".
  - **Produção dos envios** (`/marketing/parcerias/producao`): checklist do que
    preparar pra cada criadora que fechou (cupom, case, blocos, cartão à mão,
    caixa, despacho), no estilo da Central de Produção. "Por etapa" junta tudo
    pra fazer em lote (imprimir os blocos de todas de uma vez); "Por criadora"
    mostra a lista de cada uma e deixa marcar fichas pra imprimir. A lista nasce
    de um modelo (`src/lib/parcerias/producao.ts`) e pode ser ajustada na ficha.
    Impressão em A5: lista (`/imprimir/parcerias/producao`) e uma ficha de envio
    por criadora, com endereço e o que ela pediu no formulário
    (`/imprimir/parcerias/ficha?id=...`). Tabela `ItemProducaoParceria`.
  - `scripts/importar-artefato.mjs`: importa o JSON do artefato
    "Influenciadoras Onda 1" (não versionar o JSON: tem dados pessoais).

- **Marketing** (`/marketing`), mesmo login. Abas: Minhas tarefas, Calendário,
  Parcerias (acima) e Mapa.
  - **Calendário de conteúdo** (`/marketing/calendario`): 90 dias em lotes de 15
    (`MktLote`), cada conteúdo (`MktConteudo`) com canal (stories, Instagram,
    TikTok, YouTube, e-mail, blog), nível **realista** (o essencial) ou **extra**
    (completa até o ritmo do plano estratégico), gancho, roteiro cena a cena,
    legenda, CTA, o que gravar e produtos. Barra de progresso por nível e link
    da pasta do Google Drive por lote.
  - **Ficha** (`/marketing/conteudo/[id]`): aprovar o roteiro, pedir ajuste (com
    nota), “já gravei”, “postei” (com link) e desfazer o último passo.
  - **Minhas tarefas** (`/marketing/tarefas`): junta o andamento dos conteúdos
    (aprovar 3 dias antes, gravar 1 dia antes, postar no dia; só fica atrasada
    depois da data do post) com as tarefas avulsas (`MktTarefa`, com link).
  - **Editar pela tela**: “＋ Novo post” (ou o “+” de cada dia), e na ficha
    Editar, Duplicar e Arquivar/Desarquivar (arquivar guarda `arquivadoEm`, nunca
    apaga). Post vencido e não postado mostra Remarcar, “Já postei em” (a data
    real substitui a planejada) e “Não vou postar” (arquiva). Arrastar o post-it
    pra outro dia remarca. Rotas em `src/app/api/marketing/conteudos`; regras em
    `src/lib/marketing/edicao.ts` (data fora de lote cria um lote novo de 15 dias).
  - **Importar plano** (`/marketing/importar`): cola ou escolhe o JSON no
    formato de `marketing/lotes`, vê a prévia (novos, alterados, arquivados,
    tarefas) e só grava com “Aprovar e gravar”, numa transação
    (`src/lib/marketing/plano.ts`). É o caminho pras conversas do Claude
    mandarem planos sem a senha do banco de produção.
  - Os roteiros entram por arquivo: `marketing/lotes/00-lotes.json` (lotes) e
    `lote-NN.json` (conteúdos e tarefas), carregados com
    `node scripts/marketing-importar.mjs`. Por padrão o script só CRIA o que
    ainda não existe (o que a Lari editou, remarcou ou arquivou pela tela fica
    como está); `--atualizar` reescreve pelo `codigo`, mas prefira o “Importar
    plano” da tela, que mostra a prévia. Ao atualizar,
    nunca desfaz o que a Lari marcou na tela; um conteúdo com ajuste pedido volta
    pra “pra aprovar”.
  - **Campanhas** (`/marketing/campanhas`): fonte única de cada oferta
    (`MktCampanha`: oferta, desconto, cupom, brinde e quantidade, lote, frete
    grátis, produtos, início e fim, prazo de produção e último dia de pedido,
    geral ou por região, com “Calcular último dia por região”). O post ligado
    (`MktConteudo.campanhaId`) troca [OFERTA], [DESCONTO], [QTD], [BRINDE],
    [CUPOM], [FRETE], [DATA], [ÚLTIMO DIA] e [PRAZO] pelos dados da campanha
    (`src/lib/marketing/campanhas.ts`) e avisa o que falta. Sem prazo na
    campanha, [PRAZO] usa o prazo real da fila da Central (`alertas.ts`).
    Datas da marca (`MktData`: aniversário, recesso, picos de busca) aparecem
    no calendário junto com a faixa de cada campanha.
  - **Mapa**: nó central "Marketing"; tocar num braço abre os sub-braços (ex:
    Conteúdo → Instagram, TikTok, YouTube…), tocar de novo recolhe, e há o
    botão "Abrir tudo". No computador os braços ficam dos dois lados do centro;
    no celular vira uma árvore de cima pra baixo. A lista fica em
    `src/lib/marketing/mapa.ts` (sem banco): pra mudar um braço, edite só
    esse arquivo.

- **Tarefas** (`/tarefas`), mesmo login, primeiro card do menu. Organizador que
  junta o que tem pra fazer, aprovar ou conferir em todos os módulos. Abre
  sempre no **Hoje** (atrasadas, as de hoje, urgentes/prioridade, aguardando
  retorno e os próximos 7 dias) e tem também **Lista**, **Kanban** e
  **Calendário**, com filtro por categoria (módulo/departamento), tag
  (Urgente, Prioridade, Aguardando, Aprovação, Conferir), origem e busca.
  - **Manuais** (tabela `Tarefa`): título, detalhes, categoria, tags, prazo,
    link pra mais detalhes e checklist de sub-itens (barra de progresso).
    Concluída há mais de 15 dias é excluída de vez quando a tela abre.
  - **Automáticas** (`src/lib/tarefas/fontes.ts`), montadas na hora a partir
    de cada módulo e com link pro lugar certo; somem sozinhas quando a coisa é
    resolvida lá (ou pelo botão rápido daqui, que chama a API do módulo):
    - Marketing: a lista "Minhas tarefas" inteira (aprovar roteiro, gravar,
      postar, avulsas) + conteúdos esperando ajuste.
    - Parcerias: revisar capturadas, mandar DM, cobrar resposta (contatada há
      mais de 5 dias), avaliar proposta, ligar resposta do formulário,
      preparar envio (próximo item da produção), montar lista de quem fechou,
      conferir post combinado, pagar cachê e as tarefas das campanhas.
    - Financeiro: classificar produtos, atualizar o saldo em conta (mais de
      30 dias) e comprar material que acaba em menos de 1 mês.
  - A Central de Produção tem banco e login próprios: as tarefas dela ainda
    não entram aqui (a categoria Produção serve pras tarefas manuais).
  - Se um módulo der erro ao carregar, o resto aparece e a tela avisa qual
    ficou de fora.

- **Unica Box** (`/unicabox`) — gestão da assinatura mensal de papelaria,
  mesmo login. Junta as assinantes das três formas de pagamento:
  - **Shopify (Seal Subscriptions)**: o sync lê os pedidos com item
    "Unica Box" dos últimos 13 meses (renovação do Seal = pedido com
    `_sealsubscription_id`). O token do Hub **não lê nome, e-mail nem
    endereço** da cliente (dado pessoal bloqueado pelo plano da loja): isso
    entra pelo CSV do segmento **Assinantes Unica Box** (Shopify → Clientes →
    segmento → Exportar), enviado na aba Assinantes. A importação também
    completa a ficha da mesma pessoa no Mercado Pago (e-mail ou nome).
    Sem pedido pago há mais de 45 dias, a assinante do Shopify vira "pausada".
  - **Mercado Pago**: `/preapproval/search` + `/authorized_payments/search`
    (mesma lógica da Central de Produção), status da assinatura e cobranças
    pagas, falhas e estornos. Precisa de `MP_ACCESS_TOKEN`.
  - **Pix / manual**: cadastro à mão e "Registrar pagamento".
  - Abas: Visão do mês (ativas, pagas × pendentes, custo e margem da edição),
    Assinantes (ficha com endereço, tamanho A5/Personal, formato, personalização),
    Edições e envios (tema, itens com fornecedor, custo, unidades por caixa,
    prazo e etapa; lista de envios = ativas + quem pagou no mês, com etapa e
    rastreio) e Cobranças do mês. Status mudado à mão fica travado (o sync não
    desfaz). Lógica em `src/lib/unicabox/`, gravações em
    `src/app/unicabox/actions.ts` (Server Actions, cada uma confere o login).
  - **Pagamento → box** (`src/lib/unicabox/boxes.ts`): `UbCobranca.box` é a
    edição que o pagamento cobre (mês do pagamento, ou o seguinte se a ficha
    diz "paga adiantado"; dois pagamentos nunca cobrem a mesma box). "Fixar
    box" trava a escolha. Visão do mês, Cobranças e lista de envios usam a box;
    o Financeiro usa o mês do pagamento.
  - Links do Seal enviados e não pagos (rascunhos do Shopify) aparecem como
    cobrança pendente. Nota fiscal: marcação manual em cada envio.
  - Financeiro: `src/lib/unicabox/financeiro.ts` soma Mercado Pago e pix no
    Resultado do mês e no medidor do MEI (os do Seal já são pedidos do Shopify).
  - O Portal da assinante (projeto separado, `Portal Unica Box`) ganha um
    link nas abas quando `NEXT_PUBLIC_UNICABOX_PORTAL_URL` estiver definido.

- **Escritório** (`/escritorio`), mesmo login. Página de planner com a equipe
  em avatares andando numa sala; tocar em alguém abre a ficha. A gerente resume tudo e cada agente mostra
  as tarefas da sua área, trabalhando, pedindo OK ou descansando. Quem cuida
  de qual categoria fica em `src/lib/escritorio/agentes.ts`; os desenhos, em
  `src/components/escritorio/avatar.ts`. A tela se atualiza sozinha; os
  agentes não executam nada. A plaquinha de recesso da sala de produção sai
  sozinha na data `VOLTA_DA_PRODUCAO` (`src/app/escritorio/page.tsx`).
  O ADSon mostra o que a conversa de anúncios do Claude Code avisa em
  `/api/escritorio/ads` (categoria Anúncios; senha no computador da Lari, só
  a impressão digital fica no código).

Feedbacks e ideias de produto aparece como "em breve" e será construído em
outra conversa.

Ver [`../Arquitetura - Mundo da Unica.md`](../Arquitetura%20-%20Mundo%20da%20Unica.md)
para a visão completa da plataforma e o plano das próximas fases.

## Stack

- **Next.js** (App Router) na Vercel
- **Supabase Auth** — login por email/senha, usuária única (a Lari)
- **Prisma + Postgres do mesmo projeto Supabase** para os dados do
  Financeiro, num schema privado (`financeiro` em produção,
  `financeiro_teste` no desenvolvimento). Nunca no `public`, que é exposto
  pela chave pública do Supabase — `src/lib/db-url.ts` se recusa a conectar
  sem um schema privado.
- **Shopify Admin API** (só leitura: produtos e pedidos) para o catálogo e o
  faturamento do Financeiro
- As tabelas de Parcerias ficam no mesmo schema privado do Financeiro
  (`Criadora` usa `Variante` pros produtos enviados)
- **Anthropic API** (opcional, `ANTHROPIC_API_KEY`) pra análise de
  propostas pelo Claude

## Configuração local

1. Crie um projeto em [supabase.com](https://supabase.com) (gratuito).
2. No dashboard do projeto: **Authentication → Users → Add user** — crie a
   sua conta (email + senha) manualmente. Não há tela pública de cadastro
   neste app; o login é só para essa usuária.
3. Em **Settings → API**, copie a **Project URL** e a **anon public key**.
4. Copie `.env.example` para `.env.local` e preencha:
   - `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` (passo 3)
   - `NEXT_PUBLIC_CENTRAL_PRODUCAO_URL`: URL onde a Central de Produção está
     rodando (local ou já publicada)
   - `DATABASE_URL`: connection string do **Session pooler** do Supabase
     (botão Connect → Direct), terminando em `?schema=financeiro_teste`
   - `SHOPIFY_STORE_DOMAIN` e `SHOPIFY_ADMIN_ACCESS_TOKEN`: os mesmos da
     Central de Produção
   - `PARCERIAS_FORM_TOKEN`: texto longo e aleatório (senha do Apps Script
     do formulário de permuta)
   - `MP_ACCESS_TOKEN`: o mesmo da Central de Produção (Unica Box: lê as
     assinaturas e cobranças do Mercado Pago)
   - `NEXT_PUBLIC_UNICABOX_PORTAL_URL` (opcional): endereço do Portal da
     assinante, quando ele estiver no ar
   - `ANTHROPIC_API_KEY` (opcional): liga a análise de propostas pelo Claude
5. Instale as dependências, crie as tabelas no schema de teste e rode o app:

   ```bash
   npm install
   npm run db:push
   npm run dev
   ```

6. Em `/financeiro`, clique em **Sincronizar produtos do Shopify** pra puxar
   o catálogo.

## Deploy

1. Suba o repositório pro GitHub (deploy automático na Vercel a cada push
   na `main`).
2. Nas Environment Variables do projeto na Vercel, configure as mesmas
   variáveis do passo 4 — com `DATABASE_URL` terminando em
   `?schema=financeiro` (produção, não o de teste).
3. Antes do primeiro deploy com uma mudança de tabelas, aplique o schema no
   banco de produção apontando pra ele explicitamente:

   ```bash
   DATABASE_URL="...?schema=financeiro" npx prisma db push
   ```

## Estrutura

- `src/proxy.ts` — redireciona para `/login` quem não está autenticado (e
  vice-versa); renova a sessão da Supabase a cada request. No Next.js 16,
  `proxy.ts` substitui o antigo `middleware.ts`.
- `src/lib/admin.ts` — só entra quem está em `ADMIN_EMAILS`: o Supabase é o
  mesmo do portal das assinantes, então estar logado não basta. O proxy, as
  rotas (`getUsuario`) e o login usam essa checagem.
- `src/lib/supabase/client.ts` / `server.ts` — clientes Supabase para
  browser e para Server Components/Actions.
- `src/app/login/` — tela e Server Action de login.
- `src/app/page.tsx` — hub/menu com os módulos.
- `src/app/actions.ts` — Server Action de logout.
- `src/app/financeiro/` — telas do Financeiro (produtos, precificação,
  custos fixos, impressoras, ficha técnica,
  materiais, compras); `src/app/api/financeiro/` — rotas que gravam dados
  (cada uma confere o login de novo, além do proxy).
- `src/lib/financeiro/` — sync com o Shopify, cálculo de custo, consultas.
- `src/app/marketing/parcerias/`, `src/app/imprimir/`, `src/app/api/parcerias/`, `src/lib/parcerias/`,
  `src/components/parcerias/` — módulo Parcerias.
- `src/app/marketing/`, `src/components/marketing/MapaMental.tsx`,
  `src/lib/marketing/`, `src/app/api/marketing/`, `marketing/lotes/`,
  `scripts/marketing-importar.mjs` — módulo Marketing (mapa, calendário e tarefas).
- `src/app/tarefas/`, `src/components/tarefas/`, `src/lib/tarefas/`,
  `src/app/api/tarefas/` — módulo Tarefas (organizador).
- `src/app/unicabox/`, `src/components/unicabox/`, `src/lib/unicabox/` —
  módulo Unica Box (tabelas `Ub*`; produção: `prisma/sql/2026-12-11-unicabox.sql`).
- `prisma/schema.prisma` — tabelas do Financeiro, de Parcerias e do Marketing
  (`Mkt*`). Mudanças de banco em produção ficam em `prisma/sql/`.

### Regras do Financeiro

- Três tipos de produto: **produção própria** (custo = soma de quantidade ×
  custo atual de cada material da ficha técnica), **revenda** (custo de compra
  informado) e **kit** (soma do custo de outros produtos, cada um numa
  variante específica, + embalagem/extras como materiais). Kit não entra
  dentro de outro kit.
- Produto com variantes: ou uma composição só pra todas (variantes de cor),
  ou uma composição por variante (`custoPorVariante`, ex: A5 × Personal). Ao
  ligar o custo por variante, cada variante começa com uma cópia da
  composição do produto; dá pra copiar a composição de uma variante pras
  outras (filtrando pelo nome).
- Margem bruta = (preço da variante no Shopify − custo) / preço, sem taxas,
  frete ou imposto.
- O custo atual de um material é sempre o da **compra mais recente pela data
  da compra** — lançar uma compra antiga depois não "volta" o preço.
- O sync com o Shopify só atualiza título, status, link e as variantes (nome,
  SKU, preço); nunca mexe em classificação, custo ou composição. Variante que
  sumiu do Shopify fica inativa em vez de ser apagada (pode estar num kit).
- Ainda não há baixa de estoque por venda: "total já comprado" é só a soma
  das compras.

## Próximas fases (fora de escopo agora)

- **Fase 2**: login único também para a Central de Produção e para os
  módulos futuros (Supabase Auth substitui a senha própria de cada um).
- Construção do módulo Feedbacks e ideias de produto, conforme o documento
  de arquitetura.
