# AF Soluções Imobiliárias — portal imobiliário

Portal com as 16 telas do design: portal público, back office do corretor, área do administrador e área do cliente.
Stack: Next.js 16 (App Router), Drizzle ORM, Postgres no Neon (dados e arquivos), Auth.js (e-mail e senha), Vercel.

## Rodar localmente

1. `npm install`
2. Copie `.env.example` para `.env.local` e preencha (nunca versione esse arquivo).
3. `npm run db:migrate` aplica o schema no Neon; `npm run db:seed` cria dados de demonstração (bloqueado em produção).
4. `npm run dev`

Deploy na Vercel: veja [DEPLOY.md](DEPLOY.md).

## Pacote de design

O repositório também guarda o pacote de design original: telas, design system, pesquisa de funcionalidades e recursos visuais.

## Conteúdo

- `AF_Solucoes_Imobiliarias_Design.pdf`: documento consolidado com o design system, decisões de UX, arquitetura do portal e as 16 telas.
- `Pesquisa_Funcionalidades_AF.md`: comparação de recursos de Zillow, Redfin, Realtor.com, Rightmove, idealista e QuintoAndar, com recomendações e referências oficiais.
- `deck.typ`: fonte Typst do PDF consolidado. Os arquivos de imagem usados pelo documento estão em `pdfimg/`.
- `mockups/telas-base/`: dez telas iniciais em PNG.
- `mockups/novas-funcionalidades/`: seis telas adicionais em PNG, todas com 1672 × 941 px.
- `assets/fotos-referencia/`: quatro recortes de fotos de imóveis usados nas novas telas. São imagens ilustrativas reaproveitadas dos mockups existentes.
- `assets/fontes/`: arquivos da família Inter e licença incluída para referência.
- `pdfimg/`: imagens otimizadas e recursos vinculados pelo arquivo `deck.typ`.

## Índice das telas

| Nº | Tela | Arquivo |
|---:|---|---|
| 01 | Home do portal | `mockups/telas-base/01-home-AF.png` |
| 02 | Busca e resultados | `mockups/telas-base/02-busca-AF.png` |
| 03 | Detalhe do imóvel | `mockups/telas-base/03-detalhe-AF.png` |
| 04 | Vitrine do corretor | `mockups/telas-base/04-vitrine-corretor-AF.png` |
| 05 | Login do back office | `mockups/telas-base/05-login-AF.png` |
| 06 | Recuperação de senha | `mockups/telas-base/06-recuperar-senha-AF.png` |
| 07 | Cadastro do corretor e regiões atendidas | `mockups/telas-base/07-cadastro-AF.png` |
| 08 | Painel do corretor | `mockups/telas-base/08-dashboard-corretor-AF.png` |
| 09 | Novo anúncio | `mockups/telas-base/09-novo-anuncio-AF.png` |
| 10 | Moderação de anúncios no admin | `mockups/telas-base/10-admin-moderacao-AF.png` |
| 11 | Buscas salvas e alertas | `mockups/novas-funcionalidades/01-saved-AF.png` |
| 12 | Agenda de visitas | `mockups/novas-funcionalidades/02-visits-AF.png` |
| 13 | Leads e mensagens | `mockups/novas-funcionalidades/03-leads-AF.png` |
| 14 | Candidatura e proposta de locação | `mockups/novas-funcionalidades/04-rental-AF.png` |
| 15 | Planejador de custos de compra | `mockups/novas-funcionalidades/05-costs-AF.png` |
| 16 | Estimativa inicial para proprietários | `mockups/novas-funcionalidades/06-owner-AF.png` |

## Identidade visual documentada

A paleta usa amarelo âmbar `#F5B301`, âmbar escuro `#B57F00`, creme `#FFF4D6`, fundo areia `#FAF8F2`, grafite `#262626` e cinza `#6B6B6B`. A família tipográfica principal é Inter. O PDF registra componentes, escala tipográfica, espaçamento, grids, acessibilidade, padrões de navegação e decisões de UX.

Os logotipos e ícones estão incorporados às imagens finais das telas e ao PDF. Não havia um conjunto separado de ícones vetoriais ou arquivo editável de logotipo entre os assets originais; por isso, eles permanecem preservados nas telas renderizadas.

## Observações sobre os exemplos

Nomes, endereços, contatos, datas, métricas, imóveis e valores usados nos mockups são ilustrativos. As simulações de custos e estimativas não representam cotações ou avaliações reais. As funcionalidades de candidatura, alertas, visitas, mensagens e cálculos são propostas de interface, não serviços implementados.
