# Percepta

**Gere paletas e avalie a distinção entre cores.**

Português · [English](README.en.md)

O Percepta gera paletas para gráficos a partir de uma cor. Compare as cores usando **ΔE (CIEDE2000)** e explore simulações de protanopia, deuteranopia e tritanopia.

O aplicativo usa HTML, CSS e TypeScript. O Bun serve o projeto durante o desenvolvimento e gera o JavaScript para o navegador. A interface está em inglês e exibe “Percepta”. Os modos de visão combinam nomes comuns e técnicos: “Red-blind (protanopia)”, “Green-blind (deuteranopia)” e “Blue-blind (tritanopia)”.

## Comece aqui

Instale o [Bun](https://bun.sh/) **1.4.5 ou superior** e confira com `bun --version`. Não é necessário instalar Node.js ou Python.

1. Clone o repositório (substitua `URL_DO_REPOSITORIO`) e entre na pasta:

   ```sh
   git clone URL_DO_REPOSITORIO percepta
   cd percepta
   ```

2. Instale as dependências de desenvolvimento e inicie o aplicativo:

   ```sh
   bun install
   bun run dev
   ```

3. Abra [http://localhost:3000](http://localhost:3000). Mantenha o terminal aberto; pressione `Ctrl+C` para encerrar. Se a porta 3000 estiver ocupada, encerre o outro processo ou execute `bun --port 3001 ./paletas/index.html`.

Use o servidor de desenvolvimento em vez de abrir o HTML fonte diretamente: o navegador precisa do JavaScript gerado a partir do TypeScript.

## Desenvolvimento e build

| Comando | Finalidade |
| --- | --- |
| `bun run dev` | Inicia o servidor de desenvolvimento na porta 3000. |
| `bun run typecheck` | Verifica os tipos TypeScript sem gerar arquivos. |
| `bun test` | Executa os testes dos cálculos e das paletas. |
| `bun run build` | Verifica os tipos e gera o aplicativo estático em `dist/`. |

Para publicar, sirva o conteúdo de `dist/` em uma hospedagem de arquivos estáticos. Os arquivos de produção não exigem Bun no servidor. Versione `bun.lock` ao alterar dependências; para instalações reproduzíveis em CI, use `bun install --frozen-lockfile`. Os arquivos gerados e `node_modules/` são ignorados pelo Git.

## Publicação no GitHub Pages

O workflow [Deploy to GitHub Pages](.github/workflows/deploy.yml) instala a versão do Bun definida em `package.json`, instala as dependências com o lockfile, executa os testes e o build e publica somente `dist/`.

1. No repositório, abra **Settings → Pages → Build and deployment** e selecione **GitHub Actions** em **Source**.
2. Envie o workflow para a branch `main`. Cada push nessa branch inicia uma publicação; também é possível usar **Actions → Deploy to GitHub Pages → Run workflow** na branch `main`.
3. Aguarde os jobs `build` e `deploy` terminarem. O endereço publicado aparece no ambiente `github-pages` da execução.

Endereço padrão após a primeira publicação: [oliveiraleandro.github.io/percepta/](https://oliveiraleandro.github.io/percepta/). Não é necessário versionar `dist/` nem configurar um token pessoal: o workflow usa as permissões do GitHub Actions.

## Como usar

1. Escolha uma cor no seletor ou informe seu código HEX, como `#3366CC`.
2. Clique numa amostra para editar sua cor. O triângulo identifica a cor de partida.
3. Escolha o modo de visão ao lado ou abaixo de qualquer título de paleta. A escolha vale para as cinco paletas.
4. Leia na régua o ΔE entre amostras consecutivas. Em telas pequenas, os números indicam o par, inclusive nas quebras de linha.
5. Clique em um gráfico para substituí-lo na mesma posição nas cinco paletas.

Cada paleta contém **até 12 cores**. Cores repetidas após a conversão para HEX são removidas. Se restar apenas uma cor, não há pares para comparar.

| Paleta | Como é gerada |
| --- | --- |
| Monochromatic | Mantém matiz e saturação e varia a luminosidade HSL. |
| Complementary | Percorre o matiz da cor original até seu complementar, mantendo saturação e luminosidade HSL. |
| Color Wheel | Percorre o círculo cromático em passos de 30°, mantendo saturação e luminosidade HSL. |
| Triadic | Combina três matizes separados por 120° com quatro níveis de luminosidade cada. Em cinzas, os grupos coincidem. |
| Adaptive | Começa com a cor inicial. A cada passo escolhe a candidata com maior ΔE mínimo em relação às já escolhidas nos quatro modos de visão. A paleta tem 12 cores. |

A paleta Color Wheel (anteriormente “Sequential”) percorre matizes sem indicar uma ordem de grandeza.

## Exportar paletas

Abra **Export palettes** no cabeçalho e clique em um formato para baixar as cinco paletas juntas. CSS, JSON e CSV preservam a ordem das amostras. SVG e PNG incluem os blocos de cor e seus códigos HEX.

Para **Power BI**, descompacte o ZIP e importe o JSON da paleta desejada como tema de relatório. O download JSON separado contém as cinco paletas no formato do Percepta.

Para **Tableau Desktop**, descompacte o ZIP. A partir de 2025.3, crie uma paleta categórica em **Formatar → Pasta de trabalho → Paletas de cores** e cole o conteúdo de um TXT por vez em **Paste Swatches**. Até 2025.2, siga o guia do ZIP para incorporar os blocos do modelo TPS ao `Preferences.tps` existente, preservando as outras preferências.

Com uma simulação ativa, a prévia e os arquivos usam as cores de fundo das amostras. Desmarque **Use simulated colors** para usar os códigos HEX dos rótulos, incluindo as edições manuais. Essa escolha vale apenas enquanto o diálogo estiver aberto.

## Entenda os resultados

**ΔE** estima a diferença percebida entre duas cores. Valores menores indicam cores mais próximas; valores maiores indicam maior diferença no modelo. Não é uma porcentagem, uma razão de contraste ou uma nota de acessibilidade.

O aplicativo simula a visão com as matrizes de severidade máxima do modelo de Machado (2009), converte as cores exibidas para CIELAB e calcula o CIEDE2000 entre vizinhas. Uma paleta com 12 cores tem 11 medidas. Cores distantes na sequência podem parecer semelhantes sem que isso apareça na régua.

O Percepta não corrige automaticamente pares de cores semelhantes. A precisão dos cálculos e a acessibilidade da interface ainda não foram validadas de forma exaustiva.

## Estrutura do repositório

| Arquivo | Responsabilidade |
| --- | --- |
| [`paletas/index.html`](paletas/index.html) | Interface do aplicativo. |
| [`paletas/base.css`](paletas/base.css) | Fontes, temas, estilos básicos e opções de seleção única. |
| [`paletas/paletas.css`](paletas/paletas.css) | Página, controles de cor, amostras e avaliação. |
| [`paletas/seletor-graficos.css`](paletas/seletor-graficos.css) | Gráficos da página inicial e modal de seleção. |
| [`paletas/paletas.ts`](paletas/paletas.ts) | Atualização da tela e eventos. |
| [`paletas/geracao.ts`](paletas/geracao.ts) | Geração de paletas e remoção de duplicatas. |
| [`paletas/cor.ts`](paletas/cor.ts) | Conversões de cor, CIEDE2000 e simulação de visão. |
| [`docs/estudo-delta-e.pt-BR.md`](docs/estudo-delta-e.pt-BR.md) | Inspeção original, contexto sobre ΔE e bibliografia. |

## Contribua

Crie uma branch para sua mudança e abra um pull request descrevendo o problema, a solução e como verificou o resultado.

Antes de enviar mudanças na interface, confira a entrada HEX, as cinco paletas e os quatro modos de visão no navegador. Para alterações nos cálculos, compare os resultados com os [dados de referência de Sharma, Wu e Dalal](https://www.hajim.rochester.edu/ece/sites/gsharma/ciede2000/). Execute `bun test` e `bun run build` antes de enviar sua contribuição.

Ao alterar a documentação de uso, mantenha as versões em português e inglês alinhadas.

## Saiba mais

O [estudo original sobre ΔE](docs/estudo-delta-e.pt-BR.md), em português, reúne a inspeção do aplicativo, a evolução das fórmulas e referências da CIE, Color.js, X-Rite, Sharma, Wu e Dalal e Leonardo. Ele foi preservado como registro histórico; suas observações se referem à inspeção descrita no documento.

## Verificação automatizada de acessibilidade

Com Node.js e Google Chrome instalados, rode `bun run test:a11y`. A verificação usa o build local, sem servidor. Testa os temas claro e escuro em 1440 × 900 e 390 × 900, com axe-core (regras WCAG A e AA), abertura e fechamento dos diálogos por teclado e amostras de contraste de textos e ícones sobre o fundo renderizado.

O comando grava `test-results/acessibilidade.json` e retorna erro diante de violações ou de contraste abaixo de 4,5:1 para texto pequeno ou 3:1 para texto grande e ícones amostrados. A lista `revisar` contém verificações inconclusivas. A medição usa a cor inicial padrão e cobre trechos visíveis da primeira paleta e do cabeçalho. A auditoria não certifica conformidade nem substitui testes manuais de teclado, leitor de tela e distinção entre cores dos gráficos.

## Licença

Distribuído sob a [licença MIT](LICENSE).
