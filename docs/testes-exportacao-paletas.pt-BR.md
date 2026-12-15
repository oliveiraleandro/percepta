# Plano de testes de exportação de paletas

O teste começa na página publicada e termina quando alguém usa as cores do arquivo baixado. Registrar três resultados separados por formato e cenário.

1. **Download** — um clique salva exatamente um arquivo completo com nome e extensão corretos.
2. **Fidelidade** — um leitor independente recupera as três paletas com as cores esperadas, na mesma ordem e quantidade, inclusive repetições.
3. **Uso** — o aplicativo de destino consegue usar o arquivo sem correção manual do conteúdo.

Este documento descreve testes propostos. A [especificação de exportação](exportacao-paletas.pt-BR.md) define os formatos. A [suíte atual](../tests/exportacao.test.ts) verifica a geração de CSS, JSON, CSV, SVG e ambos os ZIP em memória nos quatro modos de visão. O PNG e o fluxo de download precisam de um navegador.

## Roteiro de execução

1. Rodar `bun test` e `bun run build`. Servir a pasta `dist` por HTTP com um servidor estático. Registrar a revisão, eventuais alterações locais, sistema e versão do navegador.
2. Em um perfil limpo, executar os cenários abaixo. Antes de abrir **Export palettes**, anotar por paleta e posição o HEX do rótulo e a cor de fundo calculada da amostra, convertida de RGB para HEX. Usar os fundos para a aparência simulada e os rótulos para as cores originais. Em visão normal, exigir que coincidam.
3. Conferir a prévia do diálogo contra essa referência. Para cada formato, clicar uma vez e salvar em uma pasta vazia por cenário. Conferir nome `percepta-<base>.<extensão>`, `percepta-powerbi-<base>.zip` ou `percepta-tableau-<base>.zip`, com base em minúsculas sem #. Exigir tamanho positivo, conclusão sem erro e leitura completa. O diálogo deve continuar aberto e o botão voltar a ficar disponível.
4. Ler os bytes salvos, sem chamar o gerador do Percepta para produzir o resultado esperado. Comparar cada posição com a referência da página. A comparação entre formatos é complementar, pois todos podem compartilhar o mesmo erro.
5. Usar esses mesmos arquivos nos aplicativos da tabela. Guardar os originais e as evidências de cada resultado.

## Cenários

| ID | Ação | Resultado esperado nos sete formatos |
| --- | --- | --- |
| A | Abrir o build pela primeira vez e exportar sem tocar nos controles | As três paletas já estão preenchidas na ordem Monochromatic, Complementary Range e Color Wheel. Modo normal e opção de simulação oculta. |
| B | Em visão normal, editar duas posições da mesma paleta para #3366CC | As duas posições permanecem. As demais paletas continuam iguais. |
| C | Manter as edições de B e testar protanopia, deuteranopia e tritanopia, uma por vez | A opção começa marcada. Em protanopia, as duas posições devem conter #2872D0. Os nomes dos arquivos permanecem iguais aos de B. |
| D | Em cada modo de C, desmarcar **Use simulated colors** e exportar. Fechar e reabrir | Os arquivos contêm #3366CC nas posições editadas e mantêm os mesmos nomes de B. A página mantém a simulação. Ao reabrir, a opção volta marcada e a prévia volta às cores simuladas. |
| E | Voltar à visão normal, redefinir as edições e exportar. Depois trocar a base para #808080 e exportar novamente | A redefinição restaura a paleta original. Com cinza, as contagens são 12, 1 e 1. O nome acompanha a nova base. Nenhuma posição extra. |

## Como provar que cada arquivo funciona

| Arquivo | Verificação automatizável | Prova de uso |
| --- | --- | --- |
| CSS | Carregar como folha de estilos em página vazia. Aplicar cada variável de :root a um elemento com var() e comparar o fundo calculado. Checar nomes, índices 01 em diante e ausência de variáveis extras. | Renderizar uma faixa de amostras em outra página usando apenas o CSS baixado. |
| JSON | Fazer parse, exigir version igual a 1, vision correto e três objetos com id, name e colors. IDs em ordem monochromatic, complementary e sequential. Validar cada HEX de seis dígitos. | Um script independente lê o arquivo e reconstrói as três listas por ID, sem importar código do Percepta. |
| CSV | Ler com parser CSV. Exigir cabeçalho palette,index,hex,r,g,b,vision e uma linha por amostra. Índice reinicia em 1 por paleta. Conferir cada canal inteiro de 0 a 255 contra o HEX. | Importar no Excel ou LibreOffice como UTF-8 com delimitador vírgula. Conferir sete colunas, HEX como texto e canais numéricos. No caso cinza, exigir 14 linhas de dados. Registrar a configuração regional. |
| SVG | Analisar como XML, exigir três grupos pelos IDs, conferir retângulos, preenchimentos opacos e rótulos por posição. Renderizar em navegador. | Abrir no Inkscape ou outro editor vetorial. Selecionar e recolorir um bloco isolado em uma cópia. Conferir se os demais blocos e rótulos permanecem intactos. |
| PNG | Decodificar com leitor PNG independente. Na geometria atual de 1776 × 968, ler o centro de cada bloco em (140 + 136 × coluna, 269 + 264 × linha), contando do zero. Exigir RGB exato e alfa 255. Nas posições vazias, conferir o fundo #F7F7F4. | Inserir em um slide e conferir nomes, HEX, legibilidade e ausência de cortes. Medir as cores no arquivo original, pois o slide pode redimensionar a imagem. |
| ZIP do Tableau Desktop | Conferir os três TXT com HEX separados por vírgula, o guia e os três grupos regular do TPS contra a prévia. | Seguir o [roteiro do Tableau](tableau-desktop.pt-BR.md). |
| ZIP do Power BI | Extrair com leitor diferente de fflate, verificando integridade. Exigir três nomes no padrão `percepta-powerbi-<paleta>-<base>.json` para monochromatic, complementary e color-wheel. Validar os três contra o esquema Microsoft da versão testada. Conferir name distinto e dataColors completo e ordenado. | No Power BI Desktop, importar cada JSON extraído separadamente em relatório limpo. Usar gráfico com séries ordenadas sem cores manuais e conferir as primeiras cores atribuídas. Para paleta unitária, testar uma série. Registrar versão e captura de cada tema. |

Para o Power BI, usar como referência a [documentação de temas da Microsoft](https://learn.microsoft.com/en-us/power-bi/create-reports/report-themes-create-custom). Guardar a versão do esquema junto ao resultado. O JSON genérico do Percepta é uma integração separada. A comparação no gráfico cobre somente as posições fornecidas pelo tema.

## Falhas e interação

- Em contexto novo, bloquear o carregamento do módulo ZIP sob demanda. Em teste separado, simular retorno nulo de canvas.toBlob para PNG. Cada falha deve mostrar mensagem no diálogo, gerar zero downloads e reabilitar o botão. Remover a falha e repetir, recarregando se necessário. O novo arquivo deve passar nas verificações.
- Fazer dois downloads consecutivos de formatos diferentes sem fechar o diálogo. Conferir um arquivo por ação e conteúdo independente. Alterar uma cor, reabrir e baixar novamente para detectar estado antigo.
- Usar Tab, Enter e Esc. Conferir foco de volta ao acionador. Repetir em largura de 375 px e com zoom de 200%, verificando acesso ao último formato e ao botão de fechar.

## Critério de liberação e evidências

- **Por alteração** — automatizar com Playwright no Chromium os cenários A a E, capturando o evento de download antes do clique e salvando o arquivo em disco. Incluir os testes de falha. Manter os testes Bun como primeira verificação.
- **Antes de publicar** — repetir os downloads e leituras em Firefox e WebKit. Fazer as provas de uso com uma paleta comum, uma simulada e a cinza. Priorizar PNG e Power BI na primeira rodada, pois dependem de renderização e importação externas à suíte atual.
- **Decisão** — aprovar cada formato somente quando download, fidelidade e uso passarem nos ambientes avaliados. Marcar como pendente qualquer aplicativo indisponível. Uma aprovação do esquema sozinha deixa a importação no Power BI pendente.

Copiar uma linha por combinação testada. Usar aprovado, falhou ou pendente em cada etapa.

| Revisão / data | Ambiente e versões | Cenário / modo | Formato | Download | Fidelidade | Uso | Arquivo, evidência ou divergência |
| --- | --- | --- | --- | --- | --- | --- | --- |
| | | | | | | | |

Em caso de diferença, registrar paleta, posição, valor esperado e valor encontrado. Preservar o arquivo com falha para reproduzir o problema sem depender do estado da página.
