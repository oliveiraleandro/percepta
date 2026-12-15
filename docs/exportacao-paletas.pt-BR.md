# Plano de exportação de paletas

## Experiência

O botão **Export palettes** no cabeçalho fixo abre um diálogo nativo, seguindo o padrão de **Explore charts**. Um clique no botão da linha baixa as três paletas no formato correspondente. O diálogo permanece aberto para permitir outros downloads.

- **À esquerda, Palettes** mostra Monochromatic, Complementary Range e Color Wheel, na ordem da página. Cada nome fica acima de uma faixa de amostras na ordem de Color 1 em diante. Omitir a contagem. Disponibilizar os HEX em texto acessível. Renderizar a quantidade real, sem espaços reservados. Com `#808080`, por exemplo, as três faixas têm respectivamente 12, 1 e 1 amostras.
- **À direita, Download** mostra uma lista com o formato à esquerda e um botão de download alinhado à direita em cada linha. Usar nomes acessíveis específicos, como “Download Power BI themes (ZIP)”. Exibir a extensão ao lado do formato quando necessário. Dispensar seletor, nome de arquivo visível e confirmação adicional.
- **Layout** em duas colunas acima de 1000 px e empilhado até 1000 px, com prévia acima da lista. Esse ponto de partida acompanha o cabeçalho existente. Validar com zoom e telas estreitas. Manter o botão de fechar acessível durante a rolagem, permitir Esc e devolver o foco ao acionador. Mostrar falhas de geração dentro do diálogo.
- **Simulação** indica o modo ativo junto à prévia. Se houver simulação, mostrar **Use simulated colors** marcada e explicar “Uncheck to use the HEX labels.” Ao desmarcar, atualizar a prévia e todos os downloads sem alterar a página. Na visão normal, omitir a opção. Reabrir sempre com a aparência atual da página.

## Fidelidade das cores

Em `paletas/paletas.ts`, a função `desenhar` calcula `hexes` após as edições locais e `exibidas` após a simulação. Em `paletas/render.ts`, a amostra usa `exibidas` no fundo e o HEX de origem no rótulo. Para uma amostra com rótulo `#3366CC`, o simulador atual de protanopia produz `#2872D0`. Este último é o valor padrão no arquivo enquanto essa simulação estiver ativa.

A referência é o preenchimento sólido sRGB de cada amostra, com 8 bits por canal. Preservar os valores sem passar por HSL, capturar pixels da página ou reaplicar a simulação. A aparência física também depende da tela e do gerenciamento de cor do aplicativo de destino.

## Formatos da primeira versão

| Formato | Conteúdo do arquivo | Uso |
| --- | --- | --- |
| Power BI (.zip) | Três temas JSON independentes, um por paleta | Power BI Desktop |
| Tableau Desktop (.zip) | Três TXT, modelo TPS e guia de instalação | [Plano de validação](tableau-desktop.pt-BR.md) |
| CSS | Um bloco `:root` com variáveis como `--percepta-monochromatic-01` e valores HEX | Sites e aplicações |
| JSON | Versão do esquema, modo aplicado e lista ordenada de paletas com identificador, nome e lista de cores HEX | Código e integrações |
| CSV | Uma linha por amostra com `palette,index,hex,r,g,b,vision`, índice a partir de 1 e RGB inteiro de 0 a 255 | Planilhas e análise |
| SVG | Um grupo por paleta, retângulos opacos com `fill` em HEX, nomes e códigos em texto separado das áreas de cor | Edição vetorial |
| PNG | Prancha com a mesma disposição do SVG, fundo opaco, nomes e códigos, com áreas de cor em coordenadas inteiras | Compartilhamento e apresentações |

Usar nomes como `percepta-3366cc.svg`. O modo de visão não altera os nomes dos arquivos. A cor inicial no nome é uma referência, pois as edições podem ter alterado a amostra correspondente.

## Integrações de BI

**Power BI na primeira versão.** Gerar `percepta-powerbi-3366cc.zip` com `percepta-powerbi-monochromatic-3366cc.json`, `percepta-powerbi-complementary-3366cc.json` e `percepta-powerbi-color-wheel-3366cc.json` para a base #3366CC. Cada tema contém apenas `name` (nome distinto com paleta e modo) e `dataColors` (lista ordenada de HEX). Explicar na linha “3 themes · Unzip and import one JSON”. O JSON genérico do Percepta continua separado. Usar uma biblioteca ZIP pequena, carregada sob demanda, e atualizar o lockfile se necessário.

A [documentação da Microsoft](https://learn.microsoft.com/en-us/power-bi/create-reports/report-themes-create-custom) descreve uma lista de cores de dados por tema. O Power BI pode gerar cores adicionais ao esgotar a lista. A garantia de fidelidade cobre os valores fornecidos no arquivo.

**Tableau Desktop.** Para [Tableau Desktop 2025.3 ou posterior](https://help.tableau.com/current/pro/desktop/en-us/formatting_create_custom_colors.htm), oferecer blocos de HEX separados por paleta para colar em Paste Swatches. Para versões anteriores, incluir três blocos XML de tipo `regular` para incorporar a Preferences.tps, preservando preferências existentes. Usar cores discretas para evitar interpolação. A Color Wheel do Percepta percorre matizes e não equivale à escala contínua sequencial do Tableau.

Avaliar depois Adobe Swatch Exchange (ASE) e tokens de design conforme demanda. Validar importação nas ferramentas de destino antes de anunciar compatibilidade.

## Implementação proposta

1. Guardar em memória, por identificador de paleta, cópias de `hexes` e `exibidas` a cada chamada de `desenhar`, inclusive na inicialização com HTML pré-renderizado. Quando apenas uma paleta mudar, substituir só sua entrada. Manter a geração e a remoção inicial de duplicatas existentes.
2. Ao abrir, copiar o estado das três paletas, a cor inicial e a visão. Selecionar uma das duas listas por paleta para alimentar tanto a prévia quanto todos os formatos. Preservar posições repetidas depois de edições ou simulações. Nunca preencher artificialmente até 12.
3. Criar em `paletas/exportacao.ts` funções independentes para CSS, JSON e CSV. Compartilhar as medidas da prancha entre SVG e PNG. Para PNG, desenhar em canvas sRGB e usar `toBlob`. Usar os mesmos HEX para os textos e os preenchimentos.
4. Integrar botão e diálogo em `paletas/index.html`, estilos responsivos e controlador próprio. Gerar o arquivo localmente com Blob, URL temporária e link com download. Liberar a URL após o início do download. Sem servidor ou envio de dados.
5. Entregar primeiro o fluxo completo com CSS, JSON e CSV, depois adicionar Power BI, SVG e PNG. Documentar a diferença entre rótulos e simulações nos dois READMEs.

## Critérios de aceite

- Conferir cada posição das três paletas nos quatro modos de visão. Comparar os arquivos com os preenchimentos da página, inclusive após edição individual, redefinição e mudança da cor inicial.
- Verificar o exemplo de protanopia nos dois estados da opção. Desmarcar deve preservar edições e exportar os rótulos. Fechar o diálogo deve manter a simulação da página.
- Testar uma cor inicial cinza, uma paleta reduzida a uma amostra e duas posições editadas para a mesma cor. Confirmar contagem, ordem e repetições.
- Ler os valores de CSS, JSON, CSV e SVG e comparar com a prévia. Decodificar o PNG e comparar o RGB no centro de cada bloco, com alfa 255.
- Descompactar o ZIP, validar os três JSON contra o esquema de temas da Microsoft e comparar cada dataColors com a prévia. Testar a importação individual no Power BI Desktop.
- Validar teclado, foco, layout móvel, um download por ação e primeira abertura no build pré-renderizado. Executar `bun test` e `bun run build` após a implementação.
