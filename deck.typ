#set document(title: "AF Soluções Imobiliárias · Design do portal de imóveis", author: "Manus")
#set page(paper: "a4", flipped: true, margin: 0mm)
#set text(font: "Inter", size: 9.5pt, fill: rgb("#262626"))
#set par(leading: 0.62em)

#let amber = rgb("#F5B301")
#let amberdk = rgb("#B57F00")
#let cream = rgb("#FFF4D6")
#let ink = rgb("#262626")
#let muted = rgb("#6B6B6B")
#let paper = rgb("#FAF8F2")
#let hair = rgb("#E8DFCC")

#let kicker(t) = text(size: 7.5pt, weight: "bold", fill: amberdk, tracking: 1.2pt)[#upper(t)]

#let bullets(items, gap: 4.5pt, size: 8.6pt, col: ink) = stack(
  spacing: gap,
  ..items.map(it => grid(columns: (4mm, 1fr), align: (left + horizon, left + top),
    box(width: 4mm, height: 4mm, baseline: 14%, circle(radius: 1.5pt, fill: amber, inset: 0pt)),
    text(size: size, fill: col, it),
  )),
)

#let node(title, sub, fill: white, stroke: hair, col: ink) = box(
  width: 100%, radius: 3pt, fill: fill, stroke: 0.7pt + stroke,
  inset: (x: 3.5mm, y: 2.6mm),
)[
  #text(size: 8.6pt, weight: "semibold", fill: col)[#title]
  #v(0.6mm)
  #text(size: 7pt, fill: if col == ink { muted } else { col.transparentize(30%) })[#sub]
]

#let arrow() = box(baseline: 10%)[#text(size: 11pt, fill: amber)[→]]

#let footer = context {
  set text(size: 7.5pt, fill: muted)
  grid(columns: (1fr, auto), align: (left + horizon, right + horizon),
    [AF Soluções Imobiliárias · Design do portal de anúncios de imóveis],
    [#counter(page).display()],
  )
}

// ---------- CAPA ----------
#page(margin: 0mm, background: rect(width: 100%, height: 100%, fill: amber), {
  grid(columns: (1.12fr, 0.88fr), rows: (100%), {
    block(inset: (left: 20mm, right: 12mm, top: 18mm, bottom: 16mm), {
      grid(columns: (1fr, auto), align: (left + horizon, right + horizon),
        box(baseline: -14%)[#text(size: 14pt, weight: "bold", fill: ink)[AF Soluções Imobiliárias]],
        text(size: 7.5pt, fill: ink.transparentize(25%), tracking: 1pt)[DEZ 2026],
      )
      v(1fr)
      text(size: 8pt, weight: "bold", tracking: 1.6pt, fill: ink.transparentize(12%))[DESIGN DE PRODUTO · UI/UX]
      v(4mm)
      text(size: 33pt, weight: "bold", fill: ink)[
        O portal de anúncios\
        de imóveis que conecta\
        corretores e quem\
        procura um lar.
      ]
      v(6mm)
      text(size: 10.5pt, fill: ink.transparentize(8%))[
        Proposta de telas, fluxos e sistema visual para o portal público,\
        o back office dos corretores e o admin do portal.
      ]
      v(9mm)
      grid(columns: (auto, auto, auto), column-gutter: 9mm,
        [*16 telas* \ #text(size: 7.5pt, fill: ink.transparentize(22%))[alta fidelidade]],
        [*3 áreas* \ #text(size: 7.5pt, fill: ink.transparentize(22%))[portal · corretor · admin]],
        [*1 sistema visual* \ #text(size: 7.5pt, fill: ink.transparentize(22%))[amarelo, branco e grafite]],
      )
    })
  }, {
    rect(width: 100%, height: 100%, fill: paper, inset: 0pt)[
      #place(top + right, dx: 0mm, dy: 0mm, box(width: 100%, height: 104mm, clip: true, image("pdfimg/AF/01-home-AF.jpg", width: 100%)))
      #place(bottom + left, dx: 2mm, dy: -40mm, box(width: 108mm, height: 66mm, radius: 3pt, stroke: 1pt + ink.transparentize(55%), clip: true, image("pdfimg/AF/08-dashboard-corretor-AF.jpg", width: 100%)))
      #place(bottom + left, dx: 0mm, dy: 0mm, box(fill: ink, width: 100%, height: 28mm, inset: (x: 8mm, y: 6mm))[
        #text(size: 7pt, fill: amber, weight: "bold", tracking: 1.2pt)[ESCOPO]
        #v(1.6mm)
        #text(size: 8.5pt, fill: white)[Somente telas e direção de design. Nenhum código de sistema é entregue nesta etapa.]
      ])
    ]
  })
})

// ---------- SISTEMA VISUAL ----------
#page(margin: (x: 16mm, y: 11mm), footer: footer, {
  kicker("Fundamento")
  v(1mm)
  text(size: 20pt, weight: "bold")[Sistema visual]
  v(1mm)
  text(size: 9pt, fill: muted)[Base de todas as telas: amarelo âmbar como cor de ação, branco e areia como superfícies, grafite como texto.]
  v(6mm)
  grid(columns: (1fr, 1fr, 1fr), column-gutter: 8mm, {
    block(stroke: hair, radius: 4pt, inset: 5mm, width: 100%)[
      #text(size: 8pt, weight: "bold")[Cor]
      #v(3mm)
      #grid(columns: (1fr, 1fr), rows: (9mm, 9mm, 9mm), column-gutter: 3mm, row-gutter: 2.5mm,
        box(fill: amber, radius: 2.5pt, width: 100%, height: 100%, inset: 2mm)[#text(size: 6.8pt, fill: ink)[\#F5B301]],
        box(fill: amberdk, radius: 2.5pt, width: 100%, height: 100%, inset: 2mm)[#text(size: 6.8pt, fill: white)[\#B57F00]],
        box(fill: cream, radius: 2.5pt, width: 100%, height: 100%, inset: 2mm)[#text(size: 6.8pt)[\#FFF4D6]],
        box(fill: paper, radius: 2.5pt, width: 100%, height: 100%, stroke: hair, inset: 2mm)[#text(size: 6.8pt)[\#FAF8F2]],
        box(fill: ink, radius: 2.5pt, width: 100%, height: 100%, inset: 2mm)[#text(size: 6.8pt, fill: white)[\#262626]],
        box(fill: muted, radius: 2.5pt, width: 100%, height: 100%, inset: 2mm)[#text(size: 6.8pt, fill: white)[\#6B6B6B]],
      )
      #v(3mm)
      #text(size: 7.5pt, fill: muted)[Amarelo nunca como texto corrido: apenas botões, ícones e destaques. Contraste de texto sempre em grafite.]
    ]
  }, {
    block(stroke: hair, radius: 4pt, inset: 5mm, width: 100%)[
      #text(size: 8pt, weight: "bold")[Tipografia]
      #v(3mm)
      #text(size: 17pt, weight: "bold")[Encontre o lugar certo]
      #v(1.5mm)
      #v(1mm)
      #text(size: 9pt)[Texto de apoio em grafite, 1,5 de entrelinha, largura máxima de 65 caracteres.]
      #v(2.5mm)
      #text(size: 7.5pt, fill: muted)[Inter · títulos 600/700 · corpo 400 · escala 12 / 14 / 16 / 20 / 32 / 44]
    ]
  }, {
    block(stroke: hair, radius: 4pt, inset: 5mm, width: 100%)[
      #text(size: 8pt, weight: "bold")[Componentes]
      #v(3mm)
      #box(fill: amber, radius: 6pt, inset: (x: 5mm, y: 2.2mm))[#text(size: 8pt, weight: "semibold")[Buscar imóveis]]
      #h(3mm)
      #box(stroke: 0.7pt + ink, radius: 6pt, inset: (x: 5mm, y: 2.2mm))[#text(size: 8pt)[Agendar visita]]
      #v(4mm)
      #box(fill: cream, radius: 3pt, inset: (x: 3mm, y: 1.6mm))[#text(size: 7pt, fill: amberdk, weight: "bold")[Em análise]]
      #h(2mm)
      #box(fill: rgb("#E7F5EC"), radius: 3pt, inset: (x: 3mm, y: 1.6mm))[#text(size: 7pt, fill: rgb("#1E7B45"), weight: "bold")[Publicado]]
      #h(2mm)
      #box(fill: rgb("#EFEFEF"), radius: 3pt, inset: (x: 3mm, y: 1.6mm))[#text(size: 7pt, fill: muted, weight: "bold")[Rascunho]]
      #v(4mm)
      #box(width: 100%, stroke: 0.7pt + hair, radius: 3pt, inset: 2mm)[#text(size: 7.5pt, fill: muted)[corretor\@imobiliaria.com.br]]
      #v(2mm)
      #text(size: 7.5pt, fill: muted)[Raio 12–16px em cartões, sombra suave, ícones de linha 1,5pt.]
    ]
  })
  v(4mm)
  grid(columns: (1.15fr, 1fr, 1fr), column-gutter: 8mm, {
    block(stroke: hair, radius: 4pt, inset: (x: 5mm, y: 3.6mm), width: 100%)[
      #text(size: 8pt, weight: "bold")[Grid]
      #v(2mm)
      #text(size: 7.8pt, fill: muted)[Container 1.200px · 12 colunas · gutter 24px. Back office usa 8 colunas + painel de 4.]
      #v(2.5mm)
      #grid(columns: (1fr,) * 12, column-gutter: 1.2mm, ..range(12).map(i => box(width: 100%, height: 5mm, fill: cream, radius: 1pt)))
    ]
  }, {
    block(stroke: hair, radius: 4pt, inset: (x: 5mm, y: 3.6mm), width: 100%)[
      #text(size: 8pt, weight: "bold")[Espaçamento]
      #v(2mm)
      #text(size: 7.8pt, fill: muted)[Escala base 4pt: 4, 8, 12, 16, 24, 32 e 48px.]
      #v(3mm)
      #grid(columns: (auto, auto, auto, auto, auto), column-gutter: 3mm, align: horizon,
        box(width: 3mm, height: 3mm, fill: amber), box(width: 5mm, height: 5mm, fill: amber),
        box(width: 7mm, height: 7mm, fill: amber), box(width: 10mm, height: 10mm, fill: amber),
        box(width: 14mm, height: 14mm, fill: amber),
      )
    ]
  }, {
    block(stroke: hair, radius: 4pt, inset: (x: 5mm, y: 3.6mm), width: 100%)[
      #text(size: 8pt, weight: "bold")[Acessibilidade]
      #v(2mm)
      #text(size: 7.8pt, fill: muted)[Contraste AA, foco visível em amarelo, alvos de 44px e texto alternativo em toda foto.]
    ]
  })
  v(4.5mm)
  block(fill: cream, radius: 4pt, inset: (x: 7mm, y: 4mm), width: 100%)[
    #text(size: 8pt, weight: "bold")[Princípios de UX que guiaram as telas]
    #v(2.5mm)
    #grid(columns: (1fr, 1fr, 1fr, 1fr), column-gutter: 6mm,
      [*1. Busca em um passo* \ #text(size: 7.6pt, fill: muted)[Onde, tipo e preço na home.]],
      [*2. Vitrine é a loja* \ #text(size: 7.6pt, fill: muted)[Página própria por corretor.]],
      [*3. Publicar sem atrito* \ #text(size: 7.6pt, fill: muted)[Wizard, rascunho e qualidade.]],
      [*4. Curadoria visível* \ #text(size: 7.6pt, fill: muted)[Moderação antes de publicar.]],
    )
  ]
})

// ---------- TELAS ----------
#let tela(num, name, url, img, resolves, ux, estados, metrica, nota) = page(margin: (x: 13mm, y: 10mm), footer: footer, background: rect(width: 100%, height: 100%, fill: rgb("#FCFAF4")), {
  grid(columns: (1fr, auto), align: (left + horizon, right + horizon),
    stack(spacing: 1mm,
      kicker("Tela " + num),
      text(size: 16pt, weight: "bold")[#name],
    ),
    box(baseline: -12%, inset: (x: 3mm, y: 1.5mm), fill: paper, stroke: 0.6pt + hair, radius: 20pt)[
      #text(size: 7.5pt, fill: muted)[#url]
    ]
  )
  v(3.5mm)
  grid(columns: (183mm, 1fr), column-gutter: 7mm, {
    box(width: 100%, radius: 3pt, clip: true, stroke: 0.6pt + hair, image(img, width: 100%))
  }, {
    stack(spacing: 4.5mm,
      {
        text(size: 7pt, weight: "bold", fill: amberdk, tracking: 1pt)[O QUE A TELA RESOLVE]
        v(1.8mm)
        bullets(resolves, gap: 2.8pt, size: 8.2pt)
      },
      {
        text(size: 7pt, weight: "bold", fill: amberdk, tracking: 1pt)[DECISÕES DE UX]
        v(1.8mm)
        bullets(ux, gap: 2.8pt, size: 8.2pt)
      },
    )
  })
  v(1fr)
  grid(columns: (1fr, 1fr, 1fr), column-gutter: 5mm,
    block(stroke: hair, radius: 3pt, inset: (x: 4mm, y: 3mm), width: 100%)[
      #text(size: 6.8pt, weight: "bold", fill: muted, tracking: 0.8pt)[ESTADOS A DESENHAR]
      #v(1.2mm)
      #text(size: 7.8pt)[#estados]
    ],
    block(stroke: hair, radius: 3pt, inset: (x: 4mm, y: 3mm), width: 100%)[
      #text(size: 6.8pt, weight: "bold", fill: muted, tracking: 0.8pt)[MÉTRICA DE SUCESSO]
      #v(1.2mm)
      #text(size: 7.8pt)[#metrica]
    ],
    block(fill: cream, radius: 3pt, inset: (x: 4mm, y: 3mm), width: 100%)[
      #text(size: 6.8pt, weight: "bold", fill: amberdk, tracking: 0.8pt)[NOTA DE PRODUTO]
      #v(1.2mm)
      #text(size: 7.8pt)[#nota]
    ],
  )
})

#tela("01", "Home do portal", "afsolucoes.com.br", "pdfimg/AF/01-home-AF.jpg",
  (
    [Primeira impressão da marca e da proposta: buscar imóvel sem cadastro.],
    [Carrossel "Destaques da semana" com setas, contador e atalho "Ver todos".],
    [Vitrines temáticas (lançamentos, alto padrão, compactos, comercial) como porta de entrada alternativa à busca.],
    [Faixa amarela fixa para captar corretores: "Anuncie seus imóveis na AF".],
  ),
  (
    [Busca com abas Comprar/Alugar mantém o contexto da intenção antes dos filtros.],
    [Card com preço em destaque e corretor visível: preço é o primeiro escaneamento, corretor é o sinal de confiança.],
    [Um único CTA amarelo por dobra para não competir com a busca.],
  ),
  [carregando o carrossel · semana sem destaques · versão sem conexão],
  [buscas iniciadas na home por sessão],
  [Carrossel com 4 a 8 imóveis, curado semanalmente pelo admin.],
)

#tela("02", "Busca e vitrine de resultados", "afsolucoes.com.br/comprar/apartamentos/pinheiros", "pdfimg/AF/02-busca-AF.jpg",
  (
    [Listagem com filtros persistentes à esquerda e contagem de imóveis no topo.],
    [Cada filtro mostra quantos resultados gera (Apartamento 892), evitando becos sem saída.],
    [Alternância grade/lista e "Ver no mapa" sem sair da página.],
    [Paginação com página atual em amarelo e retorno previsível.],
  ),
  (
    [Filtros aplicados devem virar chips removíveis acima da grade.],
    [Ordenação e filtros ficam na mesma faixa horizontal para leitura única.],
    [Cards padronizados: foto, selo "Novo", preço, atributos e corretor.],
  ),
  [nenhum resultado · filtro sem retorno · mapa carregando],
  [clique do resultado para o detalhe],
  [Filtros devem persistir na URL para permitir compartilhar a busca.],
)

#tela("03", "Detalhe do imóvel", "afsolucoes.com.br/imovel/vila-madalena-4821", "pdfimg/AF/03-detalhe-AF.jpg",
  (
    [Galeria dominante com miniatura, contador e "Ver todas as fotos".],
    [Preço, condomínio, IPTU e atributos (m², quartos, vagas) acima da dobra.],
    [Card do corretor fixo na rolagem, com contato em 3 campos e "Agendar visita".],
    [Mapa da localização e imóveis semelhantes para prolongar a navegação.],
  ),
  (
    [Formulário curto reduz atrito: nome, e-mail e telefone apenas.],
    [Abas "Sobre / Características / Localização / Financiamento" organizam muito conteúdo sem rolagem infinita.],
    [Bloco "Regiões atendidas" conecta o anúncio à cobertura do corretor.],
  ),
  [imóvel vendido ou suspenso · fotos carregando · corretor offline],
  [contatos qualificados por imóvel],
  [Preço e atributos sempre acima da dobra, também no mobile.],
)

#tela("04", "Vitrine do corretor", "afsolucoes.com.br/corretores/aurora-imoveis", "pdfimg/AF/04-vitrine-corretor-AF.jpg",
  (
    [Página pública que funciona como a "loja" do corretor, com link próprio para compartilhar.],
    [Selo de verificação, CRECI, avaliações e tempo médio de resposta.],
    [Mapa de regiões atendidas com bairros em destaque.],
    [Grade de imóveis da vitrine com filtros por finalidade e ordenação.],
  ),
  (
    [Métricas públicas (imóveis ativos, anos de mercado, visitas) criam prova social.],
    [WhatsApp como ação primária; "Compartilhar vitrine" como secundária.],
    [A vitrine é a base do modelo: cada corretor entra com sua própria página.],
  ),
  [vitrine sem imóveis · corretor não verificado · link expirado],
  [cliques no WhatsApp por vitrine],
  [URL amigável por corretor, base para o modelo de assinatura.],
)

#tela("05", "Login do back office", "afsolucoes.com.br/entrar", "pdfimg/AF/05-login-AF.jpg",
  (
    [Entrada única para corretores e imobiliárias, com painel de marca que comunica o valor do back office.],
    [Lembrar de mim, login social e recuperação de senha no mesmo nível de visibilidade.],
    [Caminho explícito para o primeiro acesso (solicitar cadastro).],
    [Aviso de acesso restrito reduz tentativa de login indevido.],
  ),
  (
    [Painel amarelo com três benefícios responde "por que criar conta".],
    [Formulário curto, um CTA amarelo e hierarquia clara de links.],
    [Erro, senha incorreta e bloqueio devem seguir o mesmo padrão visual.],
  ),
  [senha incorreta · conta bloqueada · verificação em duas etapas],
  [login concluído na primeira tentativa],
  [Mesmo layout para corretor e admin, com redirecionamento por perfil.],
)

#tela("06", "Recuperação de senha", "afsolucoes.com.br/recuperar-senha", "pdfimg/AF/06-recuperar-senha-AF.jpg",
  (
    [Fluxo de uma única etapa: informar e-mail e receber o link.],
    [Mensagem de sucesso confirma o envio sem revelar se o e-mail existe.],
    [Aviso de expiração do link e orientação sobre spam.],
  ),
  (
    [Card central com ícone e texto explicativo reduz a ansiedade do usuário.],
    [Retorno ao login sempre visível, inclusive na confirmação.],
    [Recomendado: tela de "criar nova senha" com requisitos de força em tempo real.],
  ),
  [e-mail não encontrado (mensagem neutra) · link expirado · reenvio],
  [conclusão do fluxo de recuperação],
  [Limite de 3 envios por hora para cada e-mail, por segurança.],
)

#tela("07", "Cadastro do corretor", "afsolucoes.com.br/cadastro", "pdfimg/AF/07-cadastro-AF.jpg",
  (
    [Wizard em 3 etapas: conta, perfil profissional e regiões atendidas.],
    [CRECI + UF validados antes da publicação do primeiro anúncio.],
    [Regiões atendidas como chips pesquisáveis, que alimentam a vitrine pública.],
    [Termos de uso e privacidade no próprio fluxo, sem página intermediária.],
  ),
  (
    [Barra de etapas sempre visível: o usuário sabe onde está e quanto falta.],
    [Somente o essencial por etapa; dados fiscais e plano ficam para depois da aprovação.],
    [Após o envio, o status "em análise" aparece no painel até o admin aprovar.],
  ),
  [CRECI em validação · e-mail já cadastrado · etapa incompleta],
  [cadastros concluídos sobre iniciados],
  [Regiões atendidas obrigatórias para ativar a vitrine pública.],
)

#tela("08", "Painel do corretor", "app.afsolucoes.com.br/painel", "pdfimg/AF/08-dashboard-corretor-AF.jpg",
  (
    [Visão geral com indicadores do mês: anúncios ativos, visualizações, contatos e taxa de resposta.],
    [Gráfico de visualizações em 30 dias para orientar ajustes de preço e fotos.],
    [Leads recentes com tempo de espera, priorizando quem contatou primeiro.],
    [Tabela "Meus anúncios" com status, desempenho e ações rápidas.],
  ),
  (
    [Menu lateral fixo com "Novo anúncio" sempre acessível e badge de mensagens.],
    [Status em três cores: publicado, em análise e rascunho.],
    [Plano profissional ancorado no rodapé do menu, sem interromper a tarefa.],
  ),
  [primeiro acesso sem anúncios · período sem movimento · dados parciais],
  [corretores que publicam em até 7 dias],
  [Indicadores calculados conforme o período selecionado no topo.],
)

#tela("09", "Novo anúncio (back office)", "app.afsolucoes.com.br/anuncios/novo", "pdfimg/AF/09-novo-anuncio-AF.jpg",
  (
    [Wizard de 4 etapas: dados do imóvel, fotos, preço/condições e revisão.],
    [Upload por arrastar e soltar, com capa definida pela primeira foto e reordenação.],
    [Medidor de qualidade do anúncio (78%) com checklist do que falta.],
    [Opção de destaque na vitrine, ligada ao plano do corretor.],
  ),
  (
    [Rascunho sempre disponível: anúncio incompleto é a maior dor do corretor.],
    [O medidor transforma completude em progresso visível e eleva a qualidade do catálogo.],
    [Validação na etapa, não no fim: erro de CEP ou preço aparece onde foi digitado.],
  ),
  [upload em andamento · foto reprovada · rascunho salvo],
  [anúncios publicados com 5 ou mais fotos],
  [Qualidade mínima de 60% para enviar o anúncio à análise do admin.],
)

#tela("10", "Moderação de anúncios (admin)", "admin.afsolucoes.com.br/anuncios/pendentes", "pdfimg/11-admin-moderacao.jpg",
  (
    [Fila de aprovação com busca, filtros por tipo e região e exportação.],
    [Prévia lateral com foto, dados do imóvel, corretor, CRECI e checklist de aprovação.],
    [Alertas de risco (preço acima da média da região) antes de publicar.],
    [Ações em um clique: aprovar, recusar ou solicitar correção ao corretor.],
  ),
  (
    [Sidebar escura separa visualmente o admin do back office do corretor.],
    [Moderação sem sair da lista: o drawer mantém o contexto da fila.],
    [Todo anúncio aprovado aqui é o que aparece no carrossel e nas vitrines da home.],
  ),
  [fila vazia · anúncio denunciado · recusa com motivo],
  [tempo médio de aprovação],
  [Toda recusa gera notificação ao corretor com o motivo da reprovação.],
)

// ---------- MAPA ----------
#page(margin: (x: 16mm, y: 13mm), footer: footer, {
  kicker("Arquitetura")
  v(1mm)
  text(size: 20pt, weight: "bold")[Mapa de navegação]
  v(1mm)
  text(size: 9pt, fill: muted)[Como as três áreas se conectam: o portal público atrai, o back office publica e o admin garante a qualidade do catálogo.]
  v(7mm)

  let lane(label, hint, nodes, fill: white, note: none) = block(width: 100%, radius: 4pt, fill: fill, stroke: 0.6pt + hair, inset: (x: 6mm, y: 5mm))[
    #grid(columns: (34mm, 1fr), column-gutter: 5mm, align: horizon, [
      #text(size: 8pt, weight: "bold", tracking: 0.8pt)[#upper(label)]
      #v(1.2mm)
      #text(size: 7pt, fill: muted)[#hint]
    ], [
      #grid(columns: (1fr,) + (auto, 1fr) * (nodes.len() - 1), column-gutter: 2.5mm, align: horizon, ..nodes.map(n => node(n.at(0), n.at(1))).enumerate().map(((i, n)) => if i == 0 { n } else { (arrow(), n) }).flatten())
    ])
    #if note != none {
      v(2.5mm)
      text(size: 7pt, fill: amberdk)[#note]
    }
  ]

  lane("1 · Visitante", "Portal público, sem login",
    (("Home", "busca + carrossel"), ("Busca", "filtros e mapa"), ("Detalhe do imóvel", "galeria + contato"), ("Vitrine do corretor", "imóveis e regiões")))
  v(2.5mm)
  lane("2 · Corretor", "Back office, após login",
    (("Login", "e-mail e senha"), ("Painel", "KPIs e leads"), ("Novo anúncio", "wizard de 4 etapas"), ("Meus anúncios", "status e desempenho")),
    fill: paper,
    note: [Saídas: "Esqueci minha senha" (recuperação) e "Primeiro acesso" (cadastro em 3 etapas com CRECI e regiões atendidas).])
  v(2.5mm)
  lane("3 · Admin", "Curadoria do portal",
    (("Visão geral", "KPIs da plataforma"), ("Moderação", "fila de pendentes"), ("Prévia do anúncio", "checklist de aprovação"), ("Aprovar / recusar", "com motivo")),
    note: [O corretor acompanha o status "em análise" em Meus anúncios até a decisão.])
  v(2.5mm)
  block(width: 100%, radius: 4pt, fill: amber, inset: (x: 6mm, y: 5mm))[
    #grid(columns: (34mm, 1fr), column-gutter: 5mm, align: horizon, [
      #text(size: 8pt, weight: "bold", tracking: 0.8pt)[4 · PUBLICAÇÃO]
      #v(1.2mm)
      #text(size: 7pt, fill: ink.transparentize(30%))[O ciclo se fecha]
    ], [
      #text(size: 8.6pt)[Anúncio aprovado entra no carrossel de destaques da home, nos resultados de busca, na vitrine do corretor e nas vitrines temáticas.]
    ])
  ]
})

// ---------- DADOS DO ANÚNCIO ----------
#page(margin: (x: 16mm, y: 13mm), footer: footer, {
  kicker("Modelo de conteúdo")
  v(1mm)
  text(size: 20pt, weight: "bold")[O que todo anúncio precisa ter]
  v(1mm)
  text(size: 9pt, fill: muted)[Base para o formulário do corretor, para a ficha pública e para o checklist do admin.]
  v(5mm)
  grid(columns: (1fr, 1fr, 1fr), column-gutter: 6mm, row-gutter: 5mm,
    block(stroke: hair, radius: 4pt, inset: 5mm, width: 100%)[
      #text(size: 8pt, weight: "bold")[Identificação]
      #v(2mm)
      #bullets(([Código do anúncio], [Finalidade: venda ou aluguel], [Tipo: apartamento, casa, studio, comercial, terreno], [Título e descrição]), gap: 2.5pt)
    ],
    block(stroke: hair, radius: 4pt, inset: 5mm, width: 100%)[
      #text(size: 8pt, weight: "bold")[Características]
      #v(2mm)
      #bullets(([Área útil e área total], [Quartos, suítes, banheiros e vagas], [Andar, condomínio e ano], [Comodidades e diferenciais]), gap: 2.5pt)
    ],
    block(stroke: hair, radius: 4pt, inset: 5mm, width: 100%)[
      #text(size: 8pt, weight: "bold")[Preço e condições]
      #v(2mm)
      #bullets(([Valor de venda ou aluguel], [Condomínio, IPTU e taxas], [Aceita financiamento, permuta], [Destaque na vitrine]), gap: 2.5pt)
    ],
    block(stroke: hair, radius: 4pt, inset: 5mm, width: 100%)[
      #text(size: 8pt, weight: "bold")[Mídia]
      #v(2mm)
      #bullets(([Até 30 fotos, com capa], [Planta e tour 360° (opcional)], [Vídeo de apresentação], [Selo de qualidade do anúncio]), gap: 2.5pt)
    ],
    block(stroke: hair, radius: 4pt, inset: 5mm, width: 100%)[
      #text(size: 8pt, weight: "bold")[Localização]
      #v(2mm)
      #bullets(([Endereço, bairro, cidade e UF], [CEP e geolocalização], [Mostrar endereço exato ou aproximado], [Região atendida pelo corretor]), gap: 2.5pt)
    ],
    block(stroke: hair, radius: 4pt, inset: 5mm, width: 100%)[
      #text(size: 8pt, weight: "bold")[Publicação e moderação]
      #v(2mm)
      #bullets(([Corretor responsável e CRECI], [Status: rascunho, em análise, publicado], [Motivo de recusa e correção], [Data de publicação e validade]), gap: 2.5pt)
    ],
  )
  v(6mm)
  block(fill: cream, radius: 4pt, inset: (x: 7mm, y: 5mm), width: 100%)[
    #text(size: 8pt, weight: "bold")[Regra de negócio sugerida]
    #v(1.5mm)
    #text(size: 8.5pt)[O corretor só publica depois de ter CRECI validado e ao menos uma região atendida cadastrada. Todo anúncio novo entra como "em análise" e só aparece no portal após aprovação do admin.]
  ]
})

// ---------- PESQUISA E NOVAS FUNCIONALIDADES ----------
#page(margin: (x: 16mm, y: 12mm), footer: footer, background: rect(width: 100%, height: 100%, fill: rgb("#FCFAF4")), {
  kicker("Benchmark de produto")
  v(1mm)
  text(size: 20pt, weight: "bold")[Recursos para ampliar a AF]
  v(1mm)
  text(size: 9pt, fill: muted)[A comparação de Zillow, Redfin, Realtor.com, Rightmove, idealista e QuintoAndar aponta seis oportunidades adaptáveis ao portal brasileiro.]
  v(6mm)
  grid(columns: (1fr, 1fr), column-gutter: 8mm, {
    block(fill: white, stroke: hair, radius: 4pt, inset: 6mm, width: 100%)[
      #text(size: 8pt, weight: "bold", fill: amberdk)[P1 · EXPERIÊNCIA E OPERAÇÃO]
      #v(3mm)
      #bullets((
        [Buscas salvas com alertas por e-mail e no portal.],
        [Agenda do corretor com solicitações e confirmação de visitas.],
        [Caixa de leads com mensagens, origem, imóvel e próxima ação.],
        [Candidatura e proposta de locação com documentos e status.],
      ), gap: 5pt, size: 8.5pt)
    ]
  }, {
    block(fill: white, stroke: hair, radius: 4pt, inset: 6mm, width: 100%)[
      #text(size: 8pt, weight: "bold", fill: amberdk)[P2 · PLANEJAMENTO E CAPTAÇÃO]
      #v(3mm)
      #bullets((
        [Planejador de custos de compra por município.],
        [Estimativa inicial para proprietário, com referências próximas.],
      ), gap: 5pt, size: 8.5pt)
      #v(5mm)
      #text(size: 8pt, weight: "bold")[Objetivo]
      #v(1.5mm)
      #text(size: 8pt, fill: muted)[Ajudar quem busca a voltar, converter contatos em atendimentos e abrir uma via de captação de anúncios.]
    ]
  })
  v(5mm)
  block(fill: cream, radius: 4pt, inset: (x: 6mm, y: 4mm), width: 100%)[
    #text(size: 8pt, weight: "bold")[Adaptação local]
    #v(1.5mm)
    #text(size: 8.3pt)[Validar taxas por município, requisitos de candidatura e qualidade dos dados de estimativa antes de transformar as simulações em serviços reais. As referências detalhadas estão no relatório de pesquisa entregue junto ao PDF.]
  ]
})

#tela("11", "Buscas salvas e alertas", "afsolucoes.com.br/minha-conta/buscas-salvas", "pdfimg/AF/expansao/01-saved-AF.png",
  (
    [Central para retomar filtros sem começar a busca do zero.],
    [Quantidade de imóveis novos e horário do último alerta.],
    [Frequência por busca, pausa e acesso aos resultados.],
  ),
  (
    [Separar preferências gerais de alerta das regras de cada busca.],
    [Indicar claramente quando não surgiram novos imóveis.],
    [Usar alertas para aumentar retorno ao portal sem exigir novo cadastro.],
  ),
  [nenhum resultado novo · alerta pausado · falha de entrega · busca expirada],
  [retorno aos imóveis alertados e cliques por notificação],
  [Frequência e canais de comunicação devem ser configuráveis pelo usuário.],
)

#tela("12", "Agenda de visitas", "app.afsolucoes.com.br/painel/agenda", "pdfimg/AF/expansao/02-visits-AF.png",
  (
    [Calendário semanal com solicitações e visitas confirmadas.],
    [Resumo de atendimentos do dia, pendências e próxima visita.],
    [Painel lateral com contato, imóvel, horário e ações rápidas.],
  ),
  (
    [Diferenciar solicitação, confirmação e cancelamento.],
    [Manter o imóvel e o contato visíveis durante a confirmação.],
    [Oferecer controle de disponibilidade e bloqueio de horários.],
  ),
  [sem visitas · horário indisponível · solicitação duplicada · cancelamento],
  [tempo entre solicitação e confirmação; visitas realizadas],
  [Exibir datas e horários no fuso local e permitir o corretor definir disponibilidade.],
)

#tela("13", "Leads e mensagens", "app.afsolucoes.com.br/painel/leads", "pdfimg/AF/expansao/03-leads-AF.png",
  (
    [Lista de contatos com filtros por situação e mensagens não lidas.],
    [Conversa centralizada com o contexto do imóvel de origem.],
    [Perfil do interessado, próxima ação e atalho para agendar visita.],
  ),
  (
    [Unir comunicação e gestão de status na mesma tela.],
    [Priorizar novos contatos e tornar visível o tempo de resposta.],
    [Preservar o contexto da conversa ao abrir outro lead.],
  ),
  [caixa vazia · contato duplicado · canal indisponível · sem resposta],
  [tempo de primeira resposta e contatos que avançam para visita],
  [Definir regras de acesso, retenção e exportação dos dados de contato.],
)

#tela("14", "Candidatura e proposta de locação", "afsolucoes.com.br/minha-conta/locacao/candidatura", "pdfimg/AF/expansao/04-rental-AF.png",
  (
    [Etapas visíveis de dados pessoais, documentos e proposta.],
    [Situação de cada documento e progresso da análise.],
    [Resumo do imóvel e envio de valor e data pretendida para mudança.],
  ),
  (
    [Permitir salvar e retomar o fluxo sem perder o progresso.],
    [Separar itens pendentes de documentos já recebidos.],
    [Manter a proposta sujeita à análise do anunciante.],
  ),
  [arquivo inválido · documento pendente · proposta atualizada · candidatura recusada],
  [candidaturas concluídas e tempo até decisão do anunciante],
  [Validar requisitos locais e proteção de documentos pessoais antes de implementar.],
)

#tela("15", "Planejador de custos de compra", "afsolucoes.com.br/comprar/planejador-de-custos", "pdfimg/AF/expansao/05-costs-AF.png",
  (
    [Simulação a partir do preço do imóvel e município.],
    [Separação dos custos adicionais e composição do total estimado.],
    [Acesso a conteúdo de apoio sobre despesas da compra.],
  ),
  (
    [Exibir premissas, itens incluídos e aviso de variação local.],
    [Atualizar o total quando o usuário muda os dados.],
    [Conectar o cálculo à busca de imóveis semelhantes.],
  ),
  [dados incompletos · município sem regra cadastrada · simulação salva],
  [uso da simulação e avanço para busca ou contato],
  [Os valores exibidos neste mockup são ilustrativos; tabelas locais precisam ser validadas.],
)

#tela("16", "Estimativa inicial para proprietário", "afsolucoes.com.br/proprietarios/avaliar-imovel", "pdfimg/AF/expansao/06-owner-AF.png",
  (
    [Formulário de tipo, finalidade, localização e características do imóvel.],
    [Faixa indicativa e anúncios próximos como referências.],
    [Próximo passo para falar com corretor que atende a região.],
  ),
  (
    [Apresentar uma faixa, não um preço garantido.],
    [Explicar quais dados influenciam o resultado.],
    [Criar uma transição clara da estimativa para captação do anúncio.],
  ),
  [região sem referências · dados insuficientes · contato solicitado],
  [estimativas concluídas que geram conversas com corretores],
  [Cobertura, dados comparáveis e linguagem da estimativa precisam ser validados localmente.],
)

// ---------- PRÓXIMOS PASSOS ----------
#page(margin: (x: 16mm, y: 13mm), footer: footer, background: rect(width: 100%, height: 100%, fill: ink), {
  set text(fill: white)
  kicker("Continuidade")
  v(1mm)
  text(size: 22pt, weight: "bold", fill: white)[Próximos passos]
  v(1mm)
  text(size: 9pt, fill: white.transparentize(30%))[O que já está desenhado e o que entra na próxima rodada.]
  v(7mm)
  grid(columns: (1fr, 1fr), column-gutter: 10mm, {
    text(size: 8pt, weight: "bold", fill: amber)[ENTREGUE NESTA ETAPA]
    v(3mm)
    bullets((
      [Sistema visual AF: cor, tipografia, componentes e princípios de UX.],
      [Dez telas-base do portal, do back office dos corretores e do admin.],
      [Seis telas adicionais priorizadas após benchmark de seis portais.],
      [Buscas salvas, visitas, leads, locação, custos e estimativa para proprietários.],
      [Regiões atendidas, fluxo de publicação e moderação de anúncios.],
      [Recomendações e referências oficiais no relatório de pesquisa complementar.],
    ), gap: 4pt, col: white)
  }, {
    text(size: 8pt, weight: "bold", fill: amber)[SUGESTÃO PARA A PRÓXIMA RODADA]
    v(3mm)
    bullets((
      [Admin: visão geral com KPIs, gráficos e fila do dia.],
      [Admin: gestão de corretores, planos e denúncias.],
      [Versões mobile da home, busca, detalhe e novas telas.],
      [Estados vazios, erro e carregamento das jornadas prioritárias.],
      [Vitrine temática e validação de custos e estimativas locais.],
      [Protótipo navegável para teste de usabilidade com clientes e corretores.],
    ), gap: 4pt, col: white)
  })
  v(12mm)
  grid(columns: (1fr, 1fr, 1fr), column-gutter: 6mm,
    block(stroke: white.transparentize(80%), radius: 4pt, inset: 5mm, width: 100%)[
      #text(size: 7pt, fill: amber, weight: "bold", tracking: 1pt)[IDENTIDADE]
      #v(1.6mm)
      #text(size: 8.4pt, fill: white)[Identidade definida: AF Soluções Imobiliárias, com monograma AF em grafite.]
    ],
    block(stroke: white.transparentize(80%), radius: 4pt, inset: 5mm, width: 100%)[
      #text(size: 7pt, fill: amber, weight: "bold", tracking: 1pt)[PALETA BASE]
      #v(1.6mm)
      #text(size: 8.4pt, fill: white)[Amarelo \#F5B301, areia \#FFF4D6, grafite \#262626 e branco.]
    ],
    block(stroke: white.transparentize(80%), radius: 4pt, inset: 5mm, width: 100%)[
      #text(size: 7pt, fill: amber, weight: "bold", tracking: 1pt)[PRÓXIMO PASSO]
      #v(1.6mm)
      #text(size: 8.4pt, fill: white)[Validar as telas e fechar o escopo antes do protótipo navegável.]
    ],
  )
  v(12mm)
  block(fill: white.transparentize(92%), radius: 4pt, inset: 7mm, width: 100%)[
    #text(size: 8pt, fill: amber, weight: "bold")[OBSERVAÇÃO]
    #v(2mm)
    #text(size: 9pt, fill: white)[A visão geral avançada do admin, a gestão de corretores e as versões mobile seguem fora do escopo desta rodada. Podem ser priorizadas em uma próxima etapa, mantendo o sistema visual AF.]
  ]
})
