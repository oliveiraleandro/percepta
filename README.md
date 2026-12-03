# Percepta — resumo do aplicativo e referências sobre ΔE

## Contexto

**Percepta** é o nome escolhido para uma ferramenta de geração e avaliação de paletas de cores destinadas a gráficos. Este documento registra o que foi observado na interface disponível em `http://localhost:8080`, em 3 de dezembro de 2026, e reúne referências para a metodologia de diferença percebida entre cores.

Na versão inspecionada, o título exibido ainda era **“Gerador de paletas”**. Nenhuma alteração foi feita no código ou na configuração do aplicativo.

## Funcionalidades observadas

### 1. Seleção da cor de partida

- Seletor visual de cor.
- Campo para entrada de código HEX.
- Exibição dos valores HSL correspondentes.
- Identificação da cor original nas paletas geradas.

A cor inicial encontrada foi `#3366CC`, apresentada como `hsl(220, 60%, 50%)`.

### 2. Três paletas com 12 cores cada

| Paleta na interface | Comportamento observado com a cor inicial                                                                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Monocromática**   | Mantém matiz e saturação e varia a luminosidade HSL. A interface descrevia cinco cores mais claras e seis mais escuras que a original, com passo aproximado de 7,7 pontos percentuais em L. |
| **Complementar**    | Apresenta uma transição entre o matiz original de 220° e seu complementar de 40°, com etapas identificadas de 0% a 100%. Os valores exibidos mantinham saturação e luminosidade.            |
| **Sequencial**      | Percorre matizes em passos de 30°, mantendo saturação e luminosidade HSL.                                                                                                                   |

**Nota de nomenclatura:** “Sequencial” é o rótulo utilizado pelo aplicativo. O comportamento observado é uma sequência de matizes ao redor do círculo cromático; esse rótulo, por si só, não demonstra uma progressão perceptiva adequada para representar valores ordenados.

Cada amostra apresenta seu número, código HEX e representação HSL.

### 3. Avaliação de diferença percebida

Para cada paleta, a interface apresenta:

- Uma matriz triangular de comparação entre pares de cores.
- Valores de diferença identificados como **ΔE (CIEDE2000)**.
- Um resumo que destaca o menor valor de diferença e o par correspondente em cada condição de visão.
- Indicação da condição de visão utilizada na matriz atual.

Exemplo observado na paleta complementar com a cor inicial `#3366CC`: as cores 2 e 3 apresentavam ΔE de **4,3 em visão normal**, **0,7 em protanopia** e **1,0 em deuteranopia**, segundo os resultados exibidos pelo aplicativo.

Esses resultados mostram que gerar uma paleta não significa garantir que todas as suas cores sejam facilmente distinguíveis.

### 4. Simulação de condições de visão

A interface oferece quatro modos:

- Visão normal.
- Protanopia.
- Deuteranopia.
- Tritanopia.

O texto do aplicativo informa que a simulação utiliza o **modelo de Machado (2009), na severidade máxima**. Essa informação foi lida na interface; a implementação do modelo não foi auditada.

Foi testada a alternância de visão normal para protanopia. A inspeção confirmou mudanças visuais nas amostras e alterações nos valores das matrizes. Ao terminar, o modo normal foi restaurado.

## Síntese da proposta atual

O Percepta combina **geração de paletas a partir de uma cor** com **avaliação da distinção perceptiva entre os pares**, incluindo visualizações simuladas de daltonismo.

Uma descrição fiel à versão observada é:

> Gere paletas e avalie a distinção entre cores.

A inspeção não demonstrou correção automática dos conflitos, garantia de acessibilidade das paletas ou conformidade de acessibilidade da própria interface.

## O que é ΔE?

**ΔE**, lido como “delta E”, representa uma diferença entre duas cores calculada por um modelo colorimétrico. Seu objetivo é aproximar a diferença numérica da diferença percebida pela visão humana.

Em termos gerais:

- **ΔE igual a zero:** as cores coincidem no modelo utilizado.
- **ΔE baixo:** as cores são perceptivamente próximas.
- **ΔE maior:** o modelo estima uma diferença maior entre as cores.

Não é uma porcentagem, uma razão de contraste nem uma nota de acessibilidade. Também não existe uma única fórmula de ΔE: é necessário informar qual foi utilizada. Valores calculados por fórmulas distintas não devem ser tratados como equivalentes.

A comparação direta de números RGB é insuficiente para esse propósito: distâncias numericamente iguais nesse espaço podem corresponder a diferenças visuais distintas. Espaços e fórmulas perceptivas procuram reduzir essa discrepância. [1][2]

## Origem e evolução do ΔE

A metodologia vem da **colorimetria**, apoiada em pesquisas de percepção visual e em necessidades de controle de reprodução de cores. A **CIE — Commission Internationale de l’Éclairage, ou Comissão Internacional de Iluminação —** desempenhou um papel central em sua padronização.

Uma aplicação industrial típica é comparar a cor impressa de uma embalagem com uma amostra de referência e decidir se a diferença está dentro da tolerância estabelecida. Nesse contexto, deseja-se uma diferença pequena. [3]

### Principais marcos

| Marco                     | Contribuição                                                                                                                                                                                   |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1976 — CIELAB e ΔE76**  | A distância entre duas cores no espaço CIELAB passa a fornecer uma estimativa simples da diferença percebida. O espaço é aproximadamente uniforme, mas apresenta limitações.                   |
| **1994 — CIE94**          | Introduz ponderações para melhorar a correspondência entre diferenças calculadas e observadas.                                                                                                 |
| **2000/2001 — CIEDE2000** | Refina as correções relativas à luminosidade, ao croma, ao matiz e à interação entre croma e matiz, com base em dados experimentais. A recomendação é publicada no relatório **CIE 142:2001**. |
| **Padronização ISO/CIE**  | A fórmula também é formalizada na série **ISO/CIE 11664-6**. A referência histórica de 2014 está listada abaixo.                                                                               |

O CIEDE2000 é uma evolução da fórmula de 1976, não uma metodologia criada originalmente para gráficos ou para simulação de daltonismo. [1][2][4]

O artigo de **Sharma, Wu e Dalal (2005)** é uma referência prática para implementar e verificar o CIEDE2000: oferece observações matemáticas e dados suplementares de teste. Ele não deve ser confundido com a publicação original da metodologia. [5]

## Uso em gráficos e limites de interpretação

Em gráficos com categorias diferentes, é útil procurar cores suficientemente separadas para facilitar a identificação de cada série. O ΔE pode ajudar a localizar pares próximos e comparar alternativas de paleta. Ferramentas como o Leonardo também oferecem avaliação de diferenças entre cores sob condições de visão distintas. [6]

Entretanto, **uma diferença de cor calculada não garante, sozinha, a legibilidade de um gráfico**. A CIE define condições de referência e fatores relacionados às condições de observação para a aplicação de seus modelos. [4]

No Percepta, devem ser tratados como procedimentos distintos:

1. **Simulação de visão:** transformação das cores para representar uma condição de visão segundo um modelo.
2. **Cálculo de diferença:** comparação das cores por uma fórmula como CIEDE2000.

A interface associa esses procedimentos, mas a sequência exata dos cálculos e sua correção não foram verificadas no código.

### Sobre os limites de 5 e 10 exibidos no aplicativo

A versão observada afirma que valores abaixo de 5 indicam confusão, de 5 a 10 pedem atenção e a partir de 10 indicam cores distintas.

**Esses limites não foram validados nesta inspeção e não devem ser apresentados como uma regra universal do CIEDE2000.** A interpretação depende da fórmula, das condições de observação e do uso pretendido. As fontes consultadas não estabelecem essa classificação como garantia geral de legibilidade em gráficos.

Recomenda-se que o Percepta:

- Identifique explicitamente a fórmula como **CIEDE2000 (ΔE₀₀)**.
- Apresente os limites adotados como critérios orientativos da ferramenta, acompanhados de justificativa e fonte.
- Evite classificar uma paleta como “acessível” apenas a partir de um valor de ΔE.
- Complemente os indicadores com visualizações em gráficos e avaliações no contexto de uso.
- Verifique a implementação com dados de referência, como os publicados por Sharma, Wu e Dalal. [5]

Esses itens são recomendações para evolução do produto, não funcionalidades confirmadas na versão inspecionada.

## Escopo da inspeção

- Observação da interface e dos resultados exibidos para a cor inicial.
- Teste da alternância para protanopia, seguido de restauração da visão normal.
- Sem auditoria do código, das conversões colorimétricas ou da precisão dos algoritmos.
- Sem teste exaustivo de outras cores de entrada ou de todos os modos de visão.
- Sem auditoria de acessibilidade da interface.

## Referências

### [1] CIE — Colorimetry, Part 6: CIEDE2000 Colour-Difference Formula

Referência **ISO/CIE 11664-6:2014(E)**. Explica a relação entre uniformidade perceptiva, CIELAB e a fórmula CIEDE2000. Esta edição é citada como referência histórica, sem afirmar que seja a edição normativa mais recente.

https://cie.co.at/publications/colorimetry-part-6-ciede2000-colour-difference-formula-1

### [2] Color.js — Color differences

Documentação técnica sobre a família de fórmulas ΔE, suas diferenças e as limitações de uniformidade perceptiva dos espaços de cor.

https://colorjs.io/docs/color-difference.html

### [3] X-Rite — Tolerancing in Flexo and Offset Printing

Exemplo de aplicação industrial do ΔE para comparar cores produzidas com cores de referência e estabelecer tolerâncias de impressão.

https://www.xrite.com/blog/tolerancing-in-flexo-and-offset-printing

### [4] CIE — Improvement to Industrial Colour-Difference Evaluation

**CIE 142:2001.** Relatório que apresenta o modelo recomendado, suas correções baseadas em dados experimentais e as condições de referência para sua aplicação.

https://www.cie.co.at/publications/improvement-industrial-colour-difference-evaluation

### [5] Sharma, G.; Wu, W.; Dalal, E. N. — The CIEDE2000 Color-Difference Formula: Implementation Notes, Supplementary Test Data, and Mathematical Observations

Publicado em _Color Research & Application_, volume 30, número 1, páginas 21–30, fevereiro de 2005.

Página dos autores com artigo, dados de teste e implementações de referência:

https://www.hajim.rochester.edu/ece/sites/gsharma/ciede2000/

DOI: https://doi.org/10.1002/col.20070

### [6] Leonardo — Color tools for design systems

Exemplo de ferramenta que combina escalas para visualização de dados, controle perceptivo e avaliação de diferenças entre cores para condições de visão distintas.

https://leonardocolor.io/

---

Documento baseado na inspeção do aplicativo e nas fontes consultadas nesta conversa. Nome adotado para o projeto: **Percepta**.
