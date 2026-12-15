# Plano de exportação para Tableau Desktop

1. Adicionar **Tableau Desktop** ao lado de Power BI em **Export palettes**. Baixar `percepta-tableau-<base>.zip` com um clique. Identificar o produto e a cor inicial também nos arquivos internos, sem o modo de visão.
2. Para 2025.3 em diante, fornecer um TXT por paleta com valores HEX separados por vírgula para **Paste Swatches**. Para 2025.2 e anteriores, incluir um modelo TPS com três blocos categóricos. Incluir instruções no ZIP e preservar o Preferences.tps do usuário.
3. Usar a mesma lista da prévia em ambos os formatos. Manter edições, ordem, repetições e paletas unitárias. Usar **Categorical** para preservar amostras individuais, inclusive na Color Wheel.
4. Validar os nomes e conteúdos nos quatro modos, testar o download no build e ler o XML com um parser independente. Testar a colagem no Desktop até a prévia, sem salvar alterações de preferências.

## Homologação no Desktop

- Em uma pasta de trabalho de teste, abrir Format → Workbook → Color Palettes → Categorical → Create Custom Palette. Usar Paste Swatches com o conteúdo de um TXT por vez. Conferir quantidade, ordem e HEX. Para uma só cor, usar Add Swatch se necessário.
- Em um perfil descartável, salvar e aplicar a uma dimensão discreta. Repetir com cores simuladas, repetidas e com a base #808080. Registrar versão, sistema e diferenças.
- Até 2025.2, em perfil de teste com uma paleta própria, copiar somente os blocos color-palette do modelo para preferences dentro de workbook. Reiniciar e conferir as três paletas e a anterior.

Referência oficial em [Create Custom Color Palettes](https://help.tableau.com/current/pro/desktop/en-us/formatting_create_custom_colors.htm).

## Resultado da verificação local

- Chrome em 1280 e 375 px de largura baixou `percepta-tableau-263ded.zip` sem transbordamento horizontal no diálogo. A leitura independente com zipfile e ElementTree confirmou a integridade do último ZIP e as 36 cores da prévia nos TXT e no TPS.
- A suíte Bun verificou os quatro modos de visão, cores repetidas e paletas reduzidas. O build passou.
- No Tableau Desktop 2026.3 para macOS, a automação alcançou o seletor de paletas categóricas, mas não conseguiu acessar a lista de criação. A colagem, o uso em gráfico e o teste em versão anterior continuam pendentes.
