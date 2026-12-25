# Diretrizes de interface do Heavy Duty

## Resumo

Este documento é o guia de interface (HIG) do Heavy Duty. Ele define layout, alvos de toque, navegação, tipografia, cor, materiais, forma, ícones, movimento e acessibilidade da PWA (`apps/ui`). A referência visual é a linguagem do iOS 27 e do macOS 27, baseada no Liquid Glass, adaptada para a web. O revisor confere cada regra no diff e na tela renderizada.

## Sumário

1. Linguagem de requisitos
2. Escopo e plataformas
3. Princípios de interface do app
4. Referência visual: Liquid Glass na web
5. Layout e margens
6. Agrupamento de conteúdo
7. Alvos de toque
8. Botões
9. Navegação
10. Tipografia
11. Cor
12. Materiais
13. Forma e cantos
14. Ícones
15. Movimento e resposta ao toque
    1. Cronômetro do exercício por tempo
    2. Descanso
16. Acessibilidade
17. Estados da interface
18. Tokens de design
19. Verificação geométrica
20. Roteiro de revisão
21. Referências

## 1. Linguagem de requisitos

As palavras-chave seguem o BCP 14 [RFC2119] [RFC8174], com a tabela de `docs/convencoes/comentarios.md`, Seção 2. Elas têm esse sentido só quando aparecem em caixa alta.

Os valores numéricos deste documento têm uma de três origens, sempre indicada:

- **HIG:** citado das Human Interface Guidelines da Apple [HIG].
- **WCAG:** citado das WCAG 2.2 [WCAG22].
- **Projeto:** decisão deste projeto, sujeita a revisão do PO.

Valor sem origem verificável fica como `[a confirmar: …]`. Não preencha lacuna com número inventado.

## 2. Escopo e plataformas

As regras valem para toda tela e todo componente de `apps/ui`.

| Contexto | Referência | Prioridade |
|---|---|---|
| PWA instalada no iPhone, na academia (persona Atleta, P1) | iOS 27 | Principal |
| PWA instalada em Android (Q02 do PRD está em aberto) | iOS 27, com o mesmo layout | Mesma do iPhone |
| Telas de administração no Mac (persona Planejador, P2) | macOS 27 | Depois do MVP (PRD, D22); onda em aberto (Q10) |
| PWA aberta no navegador do Mac, em janela larga | macOS 27 | Secundária |

A referência do macOS 27 vale para as telas de administração e para a adaptação do layout a telas largas (Seção 5.5).

A UI é uma página web. Ela segue a linguagem visual do iOS e do macOS, mas NÃO DEVE fingir ser um app nativo da Apple: não usa logotipo, marca, fonte nem ícone licenciado só para plataformas Apple (Seções 10 e 14).

## 3. Princípios de interface do app

Os princípios vêm das personas e das metas do PRD. Em conflito entre uma regra visual e um princípio, o princípio vence.

1. **Um toque por passo.** Cada passo do fluxo da academia DEVE pedir um toque (PRD, O5). A tela NÃO DEVE pedir confirmação extra no fluxo de treino, com duas exceções (PRD, D25):
   - Começar o treino DEVE pedir confirmação numa folha com o resumo da letra: exercícios, séries e duração estimada.
   - Encerrar o treino pelo botão "Encerrar", na folha da sequência do treino (Seção 9.4), DEVE pedir confirmação numa folha com as séries feitas e as que faltam. O treino que termina na última série NÃO DEVE pedir confirmação.
   - Na folha de encerrar, "Continuar" mantém o treino.
   - Descartar o treino em andamento pelo botão "Descartar", na folha da sequência do treino (Seção 9.4), DEVE pedir confirmação numa folha própria, que diz quantas séries saem. Na folha de descartar, "Continuar" mantém o treino (US-F03-09; decisão do PO no plano da onda 4b).
   - Com qualquer folha aberta, a da sequência do treino ou a de encerrar, o descanso continua contando, mas a próxima série espera a folha fechar. A série seguinte aparece quando a folha fecha, e o toque em "Próximo" espera 0,8 s depois dessa passagem.
2. **Leitura de relance.** O atleta olha o celular apoiado no banco, entre séries. Carga, repetições e descanso DEVEM ser os maiores elementos da tela de treino.
3. **Sem teclado no treino.** O fluxo de treino NÃO DEVE abrir teclado. Valores mudam por arrasto ou por toque (PRD, F04; Seção 16.3).
4. **Estado de rede visível.** Quando a série fica na fila local, a tela DEVE mostrar que o envio está pendente, sem bloquear o treino (PRD, US-F03-03).
5. **Gamificação sem comparação social.** A interface PODE mostrar pontos, níveis, recordes, medalhas e ranking pessoal, mas NÃO DEVE comparar o atleta com outras pessoas (PRD, D23; `docs/gamificacao.md`).
6. **Sem texto de instrução no fluxo da academia.** As telas do fluxo da academia NÃO DEVEM ter texto de instrução, como "Toque numa letra para começar". O significado vem do rótulo do controle, do ícone e do indicador visual. Rótulo de estado, como "Sugerida", não é instrução (US-F03-01).
7. **Indicador visual antes de texto.** Progresso e estado DEVERIAM aparecer num indicador visual (barra, pontos, anel) antes de aparecer em texto. O indicador DEVE ter papel e nome acessíveis, como `role="progressbar"` com `aria-valuetext` "1 de 3" (Seção 16.1; US-F03-01).

## 4. Referência visual: Liquid Glass na web

O Liquid Glass é a linguagem visual que a Apple introduziu no iOS 26 e no macOS 26 [APPLE-LG]. A linguagem separa duas camadas:

| Camada | Conteúdo | Material |
|---|---|---|
| Conteúdo | Treino do dia, séries, histórico | Fundo opaco |
| Controles e navegação | Barra de abas, barra de ferramentas, botões flutuantes, folhas | Vidro translúcido que flutua sobre o conteúdo |

Regras:

- O material de vidro DEVE ficar só na camada de controles e navegação. O conteúdo NÃO DEVE usar vidro.
- Vidro NÃO DEVE ficar sobre vidro.
- O texto sobre vidro DEVE manter o contraste da Seção 11.3 em qualquer conteúdo que passe por trás.

Segundo a cobertura de imprensa, o iOS 27 e o macOS 27 reduzem a transparência padrão do Liquid Glass e acrescentam um controle de transparência nos Ajustes, de "ultraclear" a "fully tinted" [IOS27-IMPRENSA] [a confirmar no HIG em developer.apple.com]. Uma página web não lê esse ajuste. Por isso:

- O vidro do app DEVERIA usar a transparência reduzida como padrão (Seção 12).
- O vidro DEVE virar fundo opaco quando o usuário pede menos transparência ou mais contraste (Seção 12).

## 5. Layout e margens

### 5.1. Área segura

- A página DEVE declarar `viewport-fit=cover` e respeitar `env(safe-area-inset-*)` em todo controle perto da borda.
- Fundo e imagem PODEM ir até a borda física. Controle interativo NÃO DEVE encostar na borda física.
- A faixa da barra de status DEVE ser opaca, na cor `--color-background`, sem degradê nem desfoque (#113). No app instalado, o iOS 26 pinta sob a barra de status um efeito de borda com degradê e desfoque, que cobria o topo das telas do treino. Pelos relatos do WebKit [WEBKIT-EDGE], o Safari troca esse efeito por uma cor sólida quando um elemento fixo encosta na borda de cima, e usa a cor dele. Por isso o layout raiz tem uma faixa fixa, `aria-hidden`, com a altura de `env(safe-area-inset-top)` e o fundo da página. O `themeColor` também é o fundo da página, claro e escuro. O estilo da barra continua `default`: `black-translucent` deixaria o texto da barra branco sobre o fundo claro [a confirmar no iPhone com o iOS 26 e o iOS 27].
- O topo das telas do treino DEVE ficar 8 px (`--space-8`) abaixo da margem de segurança. A folga mantém o som, a barra de exercícios e o tempo total fora do efeito de borda, se alguma versão do iOS ainda o mostrar.

### 5.2. Margens laterais

- O conteúdo DEVE respeitar uma margem lateral fixa em toda a tela. Valor: 16 px no celular (Projeto, alinhado à margem padrão do iOS [a confirmar: valor publicado no HIG]).
- Botão de largura total NÃO DEVERIA ser o padrão. "Buttons feel at home ... when they respect system-defined margins and are inset from the edges of the screen" [HIG-BUTTONS].

### 5.3. Escala de espaçamento

O espaçamento DEVE usar a escala de tokens da Seção 18, com base de 4 px (Projeto): 4, 8, 12, 16, 20, 24, 32, 40 e 48 px.

### 5.4. Ordem de leitura

- O item mais importante DEVE ficar perto do topo e da borda inicial [HIG-LAYOUT].
- Os componentes DEVEM estar alinhados entre si. Borda desalinhada parece descuido mesmo com espaçamento correto.
- O conteúdo que não cabe na primeira tela DEVE dar pista de que existe mais (revelação progressiva), em vez de sumir sem rastro.
- Na tela de treino, a ação principal ("Próximo") DEVERIA ficar na metade de baixo da tela, ao alcance do polegar (Projeto).

### 5.5. Tela larga e administração (referência macOS 27)

- Acima de 768 px de largura (Projeto [a confirmar]), a tela de treino DEVERIA ficar numa coluna central com largura máxima de 640 px (Projeto [a confirmar]), em vez de esticar.
- As telas de administração (exercícios, programas e histórico) DEVERIAM seguir a estrutura de janela do macOS 27: barra lateral para as seções, barra de ferramentas para as ações da tela atual e área de conteúdo.
- A barra lateral é navegação. Ela segue as regras de navegação da Seção 9.1: troca de seção, nunca ação.
- Ações destrutivas na administração, como remover um treino, DEVEM pedir confirmação explícita (PRD, US-F06-02).
- No celular, "Apagar treino" fica no detalhe do histórico e DEVE pedir confirmação numa folha com papel `alertdialog`, com a letra, a data e as séries que saem (PRD, US-F20-02). O treino que ainda está no aparelho (em andamento ou com item na fila de envio) NÃO DEVE oferecer "Apagar treino"; a saída do treino em andamento é "Descartar".
- Os alvos de toque da Seção 7 valem também em tela larga, porque a PWA pode ser usada por toque num tablet (Projeto).

## 6. Agrupamento de conteúdo

- Grupos DEVEM ser separados por borda, mudança de cor de fundo ou divisor, não só por espaço [HIG-BOXES].
- Subgrupo DEVE usar espaçamento e alinhamento, não caixa dentro de caixa.
- Espaçamento menor indica relação maior. Espaçamento maior indica relação menor.
- Caixa DEVE ser pequena em relação ao contêiner. Caixa do tamanho da tela não separa nada.
- Título de grupo DEVE ser uma frase curta, em caixa de frase, sem pontuação final.

## 7. Alvos de toque

- Todo elemento tocável DEVE ter área de toque de pelo menos 44 × 44 px. "A button needs a hit region of at least 44×44 pt" [HIG-BUTTONS]. Na web, 1 pt corresponde a 1 px CSS na escala base. O valor coincide com o critério 2.5.5 das WCAG 2.2 [WCAG22].
- O desenho do ícone PODE ser menor que 44 px. O padding invisível completa a área de toque; a arte não aumenta.
- Os controles da tela de treino ("Próximo", ajuste de valor) DEVERIAM ter pelo menos 56 px de altura (Projeto), porque o atleta toca com a mão suada ou ocupada.
- Os botões "Entrar" e "Próximo" têm 64 px de altura (`--target-large`, Protótipo v1, `.btn-xl`). Os botões das folhas abertas na tela de treino têm 56 px.
- Duas áreas de toque NÃO DEVEM se sobrepor. A distância entre duas áreas vizinhas DEVERIA ser de pelo menos 8 px (Projeto).

```css
.icon-button {
  width: 24px;
  height: 24px;
  padding: 10px;
  box-sizing: content-box;
}
```

## 8. Botões

- O botão preferido DEVE se destacar pelo estilo (preenchimento ou cor de destaque), não pelo tamanho [HIG-BUTTONS]. Botões de uma mesma linha têm o mesmo tamanho.
- Uma tela NÃO DEVE ter mais de 2 botões de estilo proeminente [HIG-BUTTONS].
- Se o conteúdo atrás do botão já é colorido, o rótulo do botão DEVERIA ser monocromático.
- Todo botão DEVE ter estado pressionado, mostrado no `pointerdown`. "Without a press state, a button can feel unresponsive" [HIG-BUTTONS].
- Botão do Liquid Glass usa forma de cápsula ou círculo. Os botões do app DEVERIAM usar cápsula para ação com rótulo e círculo para ação só com ícone (Seção 13).

## 9. Navegação

### 9.1. Barra de abas

- A barra de abas DEVE servir só para trocar de seção, nunca para executar ação [HIG-TABBARS]. Ação sobre a tela atual vai para a barra de ferramentas ou para um botão flutuante independente.
- A barra de abas DEVE ficar visível em todas as seções. Exceção: folha ou modal de tela cheia temporário.
- Aba de seção vazia NÃO DEVE sumir nem ficar desativada. A seção mostra um estado vazio com explicação (Seção 17).
- O rótulo da aba DEVERIA ter uma palavra. Todas as abas usam o mesmo estilo de ícone.
- O selo (ponto ou número) DEVE marcar só informação que pede atenção.
- No estilo do iOS 27, a barra de abas flutua sobre o conteúdo, com material de vidro (Seção 12).
- A barra de abas do app tem três abas, nesta ordem: "Treino" (`/`, ícone `Dumbbell`), "Mapa" (`/mapa`, ícone `PersonStanding`) e "Período" (`/periodo`, ícone `Calendar`), como no protótipo v1 (PRD, D108). A barra é um `nav` com o nome acessível "Seções", e a aba da seção atual leva `aria-current="page"`.
- A tela de treino em andamento é tela cheia temporária: a barra de abas NÃO DEVE aparecer nela, do "Começar" até o treino concluído ou encerrado. O histórico e o detalhe do treino também não mostram a barra, porque são consulta aberta a partir do treino do dia, com o voltar (Seção 9.2).

### 9.2. Navegação no MVP

O MVP tem uma seção na UI, o treino (PRD, ondas 1 a 4). Uma barra de abas com uma aba só NÃO DEVE existir. A barra de abas entra quando a UI tiver 2 seções ou mais, e entra na onda 7b, com o treino, o mapa do corpo e o período (D108).

Exceção da onda 4b (decisão do PO no plano da onda, 2026-11-23): o histórico no celular (PRD, F20) é a segunda seção, mas não abre a barra de abas. A entrada é um botão de ícone no cabeçalho do treino do dia, com o nome acessível "Histórico", que leva à rota `/historico`. O histórico e o detalhe do treino têm o voltar no canto de cima, à esquerda. Motivo: a barra de abas pesa no fluxo da academia, e o histórico é consulta, não passo do treino. A exceção vale até a barra de abas entrar; aí o histórico vira aba, se o PO confirmar (Protótipo v2).

Extensão da exceção na onda 7a (decisão do PO no plano da onda, 2026-11-25; PRD, D87 e D92): o mapa do corpo (F08) é a terceira seção e também não abre a barra de abas. O cabeçalho do treino do dia ganha mais dois botões de ícone, ao lado de "Histórico": "Mapa", que leva à rota `/mapa`, e "Avisos" (sino), que abre a folha dos avisos no celular (F09). O mapa tem o voltar no canto de cima, à esquerda, como o histórico. Os três botões seguem a Seção 7 (alvo de toque) e têm nome acessível. A barra de abas entra na onda 7b, uma vez só, com o treino, o mapa e o período; o lugar do histórico e dos avisos nessa barra fica para o plano da onda 7b.

Barra de abas da onda 7b (decisão do PO no plano da onda, 2026-11-27; PRD, D108): a UI passa a ter três seções na barra de abas, Treino, Mapa e Período (Seção 9.1), e a exceção das ondas 4b e 7a termina para o mapa. O ícone "Mapa" sai do cabeçalho do treino do dia, e o mapa perde o voltar: a entrada é a aba. O cabeçalho do treino do dia fica com dois botões de ícone, "Avisos" (sino) e "Histórico". O histórico continua fora da barra, como consulta: a entrada é o ícone do cabeçalho, com o voltar no canto de cima, à esquerda, e a barra não aparece no histórico nem no detalhe do treino. O fluxo da academia não muda.

### 9.3. Botão flutuante sobre a barra de abas

O HIG não especifica botão de ação central sobre a barra de abas. Se o app adotar esse padrão:

- O botão DEVE ser um elemento independente, não um item da lista de abas.
- A barra DEVE reservar um espaço vazio do tamanho do botão, para o botão não cobrir a área de toque das abas vizinhas.
- A altura que o botão sobe acima da barra é escolha visual do PO. Ponto de partida: 15 % a 20 % da altura do botão, medidos contra o centro visual dos ícones das abas.

### 9.4. Navegação no treino

- O topo da tela de treino DEVE ter um controle com a letra e a barra de exercícios. Um toque nele abre a folha da sequência do treino (PRD, US-F03-04).
- O canto superior esquerdo das telas do treino DEVE ter um só botão de som, de ícone, com `aria-pressed`, o nome acessível "Som" e área de toque de 44 × 44 px ou mais (PRD, D111). O botão liga e desliga todos os sons do treino: o cronômetro, o descanso e o jogo. A escolha DEVE ficar guardada no aparelho e vir ligada por padrão, e ligar o som DEVE liberar o áudio dentro do toque. Nenhuma outra tela do treino tem chave de som.
- Ao lado do controle do topo, o tempo total do treino DEVE aparecer em `m:ss` (`h:mm:ss` a partir de 1 h), contado do toque em "Começar", com `role="timer"` e o nome acessível "Tempo total". O relógio fica fora do botão, porque o conteúdo de um botão não chega ao leitor de tela. No treino concluído, o relógio para no fim, e o resumo mostra "Tempo total · 52 min". O treino encerrado antes, com série registrada, mostra no treino do dia o aviso "Treino encerrado · 34 min" (US-F03-08, D48).
- A folha DEVE listar os exercícios da letra com o estado de cada um: feito, com as séries registradas (US-F03-06); atual; pulado; ou por fazer.
- A lista das séries registradas DEVE aparecer só no exercício feito e DEVE ser só de leitura: o item da série não é um controle e não leva a ação nenhuma. Cada item mostra o número da série, a carga em kg e as repetições ou os segundos registrados. O leitor de tela DEVE ler a série por extenso, como "Série 1: 42,5 kg, 10 repetições" (US-F03-06).
- Quando a folha passa da altura da tela, a lista de exercícios DEVE rolar dentro da folha, com o título, "Fechar" e "Encerrar" sempre visíveis. A página atrás da folha NÃO DEVE rolar (US-F03-06).
- Um toque num exercício que falta DEVE levar a ele. Durante o descanso, o exercício escolhido vira o próximo, e o descanso continua.
- Com a folha da sequência aberta, o descanso continua contando, mas a passagem à série seguinte espera a folha fechar (Seção 3, princípio 1).
- O exercício atual DEVE ter a ação "Pular" (US-F03-05), com área de toque de 56 px ou mais, e o texto do botão DEVE dizer o nome do exercício no nome acessível. A ação "Pular" NÃO DEVE aparecer quando não resta outro exercício, não pulado, com série por fazer: nesse caso o atleta termina o exercício ou encerra o treino. A ação NÃO DEVE depender de gesto (WCAG 2.5.7).
- O exercício pulado continua na lista com o texto "Pulado" e PODE ser feito depois. A tela de treino terminado DEVE mostrar a seção "Ficaram de fora" com os exercícios pulados que não foram feitos, e NÃO DEVE mostrar a seção quando nada ficou de fora.
- O botão "Descartar" DEVE ficar na folha da sequência, abaixo de "Encerrar", com a cor da ação destrutiva, e NÃO DEVE aparecer no treino concluído (US-F03-09, D26).
- O botão de encerrar o treino DEVE ficar na folha da sequência, não no topo da tela de treino (PRD, D26). O canto superior é o lugar onde se espera o voltar e fica longe do polegar, o que facilita o toque acidental.
- As fases de execução do treino (série, aquecimento, descanso, contagem e execução do exercício por tempo) NÃO DEVEM rolar, em nenhuma altura suportada, nem arrastando com o dedo (#44, #113). A página fica travada na altura visível e sem o elástico do iOS (`overscroll-behavior: none`). O treino concluído é outra tela: rola quando o resumo passa da altura, com "Fechar" fixo (Seção 15.2).
- A tela de execução DEVE ter três faixas: o topo, a região do meio e a base, com os avisos da fila e "Próximo" fixo na largura toda. Só a região do meio cede. Quando o conteúdo não cabe, a região passa a um degrau mais denso, medido no aparelho, até caber: o compacto tira espaço e decoração (margens menores, rodas sem os valores vizinhos, título menor, anel menor); o apertado também tira o secundário (título numa linha, "1RM estimado", painel de níveis e "A seguir"). Carga, repetições ou tempo, RPE e "Próximo" NÃO DEVEM ser cortados. "Retomada" e a faixa de %1RM ficam, porque explicam a carga mostrada.
- A menor tela suportada na altura é a do iPhone SE de 2ª e 3ª geração: 375 × 667 px, com 20 px de margem no topo. O e2e `workout-screen-fit.feature` passa por todas as fases nessa tela e num iPhone com Dynamic Island (393 × 852 px, margens de 59 px e 34 px), com o conteúdo do F21.

## 10. Tipografia

### 10.1. Família

- A fonte DEVE ser a fonte do sistema, pela pilha `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`. No iPhone e no Mac, a pilha mostra a fonte do sistema da Apple sem distribuir o arquivo.
- O app NÃO DEVE incluir nem servir os arquivos da família SF. A licença da Apple restringe essas fontes a apps para plataformas Apple [APPLE-FONTS].

### 10.2. Tamanho e escala

- O tamanho da fonte DEVE estar em `rem` e acompanhar o ajuste de tamanho de texto do usuário.
- No Safari do iOS, o texto DEVE seguir o Dynamic Type por `font: -apple-system-body` na raiz, dentro de `@supports (font: -apple-system-body)`. A mesma regra repõe `font-family: var(--font-sans)`, e os outros navegadores mantêm a escala em `rem` (US-F03-01).
- A conferência do Dynamic Type no iPhone é tarefa manual: o Chromium do e2e não aceita `-apple-system-body`.
- O texto do corpo NÃO DEVE ficar abaixo de 1 rem (Projeto).

### 10.3. Números do treino

- Carga, repetições, tempo e descanso DEVEM usar `font-variant-numeric: tabular-nums`. Assim, os dígitos do cronômetro não mudam de largura a cada segundo.
- A unidade (`kg`, `s`) DEVERIA ter tamanho menor e peso menor que o número.

## 11. Cor

### 11.1. Papéis

- Cada cor DEVE ter um papel só em toda a interface [HIG-COLOR]. Se a cor de destaque indica elemento interativo, ela NÃO DEVE marcar texto só enfatizado, título ou contagem.
- A cor NÃO DEVE ser o único sinal de um estado. O estado também tem texto ou ícone.

| Papel | Token | Uso |
|---|---|---|
| Destaque | `--color-accent` | Só elemento interativo: botão proeminente, aba ativa, link e o contorno e o rótulo do cartão sugerido no treino do dia, que é a escolha proeminente da lista (D113, D115) |
| Texto | `--color-label`, `--color-label-secondary` | Texto principal e secundário |
| Fundo | `--color-background`, `--color-background-grouped` | Camada de conteúdo |
| Separador | `--color-separator` | Divisores e bordas de grupo |
| Sucesso | `--color-success` | Série registrada, envio concluído e treino concluído |
| Atenção | `--color-warning` | Envio pendente sem rede |
| Erro | `--color-danger` | Falha e ação destrutiva |
| Janela de atividade | `--color-window-open`, `--color-window-rest`, `--color-window-cooling` | Só o estado da janela, em todo o app: verde para em janela, vermelho-alaranjado para descansando e azul para esfriando, cada um com o seu ícone (Seção 14). O texto ao lado usa `--color-label`. A janela aberta também marca o ×2 dos pontos e as janelas aproveitadas (ondas 6 e 7) |
| Figura do mapa | `--color-body-base`, `--color-body-plate` | Só a figura do mapa do corpo: contorno, cabeça, mãos e pés, e as placas dos músculos fora do catálogo e dos grupos neutros (protótipo v3) |
| Pontos e nível | `--color-game-xp`, `--color-game-xp-2` | Só gamificação: pontos, barra e selo de nível (ondas 5 a 7) |
| Faixa de nível | `--color-tier-1` a `--color-tier-4` | Só gamificação: selo de nível em bronze, prata, ouro e violeta. Cada faixa também tem forma própria (círculo, escudo, hexágono e estrela), para não depender só da cor (`docs/gamificacao.md`) |
| Medalha e ranking | `--color-game-gold` | Só gamificação: medalhas e posições do ranking pessoal |
| Recorde | `--color-game-record` | Só gamificação: marca e destaque de recorde |
| Sequência de semanas | `--color-game-flame` | Só gamificação: ícone da sequência |

Os valores das cores, nos temas claro e escuro e no contraste alto, estão na Seção 18.

### 11.2. Aparência

- Toda cor DEVE ter variante clara, variante escura e variante de contraste alto de cada uma [HIG-COLOR].
- A aparência DEVE seguir `prefers-color-scheme` e `prefers-contrast`.

### 11.3. Contraste

| Elemento | Contraste mínimo | Origem |
|---|---|---|
| Texto normal | 4,5:1 | WCAG 1.4.3 |
| Texto grande (a partir de 24 px, ou 18,66 px em negrito) | 3:1 | WCAG 1.4.3 |
| Borda de controle, ícone e indicador de estado | 3:1 | WCAG 1.4.11 |

As cores de sucesso e de atenção marcam só ícone e indicador (3:1). Elas NÃO DEVEM colorir texto normal, porque no tema claro medem 3,95:1 (sucesso) e 4,29:1 (atenção) contra `--color-background`.

O contraste de texto sobre vidro DEVE ser medido contra o fundo mais claro e o mais escuro que podem passar por trás.

## 12. Materiais

- O vidro DEVE usar `backdrop-filter` com desfoque e um preenchimento semitransparente, nos tokens `--material-glass` e `--material-glass-fill`.
- O preenchimento do vidro DEVERIA ter opacidade alta o bastante para o texto passar na Seção 11.3 sem depender do conteúdo de trás (Projeto, alinhado à transparência reduzida do iOS 27).
- O vidro DEVE ter borda de 1 px em `--material-glass-border` e sombra `--shadow-glass`. A folha DEVE usar `--material-sheet-fill` com o mesmo desfoque, a mesma borda e a mesma sombra. Os valores estão na Seção 18.
- O vidro e a folha DEVEM virar fundo opaco `--color-background-elevated` nestes casos, e no contraste alto a borda passa a ter 1 px em `--color-label`:

```css
@supports not (backdrop-filter: blur(1px)) {
  .glass { background: var(--color-background-elevated); }
}

@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  .glass {
    backdrop-filter: none;
    background: var(--color-background-elevated);
  }
}
```

O suporte de navegador a `prefers-reduced-transparency` varia [a confirmar na primeira tela com vidro]. A regra com `prefers-contrast` cobre parte dos casos.

## 13. Forma e cantos

- Os cantos DEVEM ser concêntricos: o raio interno é o raio externo menos o padding entre as duas formas. Um botão dentro de um cartão com raio 20 px e padding 8 px tem raio 12 px.
- Os tokens de raio (`--radius-*`) DEVEM ser usados em vez de valor solto. Os valores estão na Seção 18.
- A Apple usa curva contínua nos cantos (superelipse). O HIG não publica um percentual de raio para elementos de interface em geral. Não cite números como "22,37 %" como regra da Apple.
- Na web, `border-radius` comum é o padrão. `corner-shape: squircle` PODE entrar como melhoria progressiva onde o navegador aceitar [a confirmar: suporte em 2026].
- Botão com rótulo DEVERIA ser cápsula (`border-radius: 9999px`). Botão só com ícone DEVERIA ser círculo.

## 14. Ícones

- O app DEVE usar um conjunto de ícones só, com tamanho, traço e nível de detalhe iguais.
- O app NÃO DEVE usar SF Symbols. A licença da Apple restringe os símbolos a apps para plataformas Apple [APPLE-SFSYMBOLS]. O conjunto escolhido DEVE ter licença compatível com MIT. O conjunto do app é o Lucide (`lucide-react`, ISC), conforme a ADR-016.
- O traço do ícone DEVERIA combinar com o peso do texto vizinho.
- Ícone assimétrico DEVE ser centralizado opticamente, não pela caixa delimitadora.
- Ícone sem rótulo visível DEVE ter nome acessível (`aria-label`).
- Cada estado da janela DEVE ter um ícone só, com a sua cor, em todo lugar que mostra o estado com ícone (treino do dia, lista e detalhe do grupo no mapa do corpo e as telas novas): `Sun` em `--color-window-open` (em janela), `Hourglass` em `--color-window-rest` (descansando) e `Snowflake` em `--color-window-cooling` (esfriando). O componente comum é `WindowStateIcon` (`apps/ui/src/shared/window-state-icon.tsx`); nenhuma tela DEVE desenhar o par por conta própria. O grupo sem janela (sem treino ou fora do programa) não tem ícone de estado (decisão do PO, 2026-12-24).
- Os elementos de gamificação (pontos, nível, medalha, ranking, recorde, sequência e meta semanal) PODEM usar ícones preenchidos com gradiente, nas cores de jogo da Seção 11.1, para se distinguirem dos ícones de traço da interface (`docs/gamificacao.md`).

## 15. Movimento e resposta ao toque

- O estado pressionado DEVE aparecer no `pointerdown`, não na soltura do toque.
- A transição entre estados DEVERIA durar até 300 ms (Projeto [a confirmar]). As durações são os tokens `--duration-fast` (estado pressionado), `--duration-medium`, `--duration-base`, `--duration-countdown` (número da contagem de 3 s), `--duration-toast` (tempo de exibição do aviso flutuante), `--duration-points` (subida dos pontos da série), `--duration-level-bar` (barra de nível) e `--duration-level-celebration` (tela cheia da faixa), com valores na Seção 18.
- O movimento DEVE ser reduzido a troca de opacidade, ou retirado, com `prefers-reduced-motion: reduce`.
- O fim do descanso DEVE ter sinal visual. O Safari do iOS não aceita a Vibration API, então a interface NÃO DEVE depender de vibração.
- As regras detalhadas de animação, mola e gesto ficam para um documento próprio [a confirmar: quando a onda 3 começar].
- Som, vibração e animações longas (pontos que sobem, subida de nível em tela cheia, medalha) PODEM ser usados só nos elementos de gamificação, conforme `docs/gamificacao.md`, no cronômetro do exercício por tempo (Seção 15.1) e nos 3 últimos segundos do descanso (Seção 15.2). O som DEVE ter um botão para desligar, o botão de som único das telas do treino (Seção 9.4). Uma informação NÃO DEVE depender só de som ou de vibração.
- Os pontos da série sobem do "Próximo" no registro, em gradiente de `--color-game-xp` a `--color-game-xp-2`, com a marca "×2" quando a série está em janela (US-F10-01). O elemento é decorativo: a região `aria-live="polite"` anuncia os pontos com a série ("Série 1 de 3 registrada, 20 pontos em dobro"). Com `prefers-reduced-motion: reduce`, os pontos só aparecem e somem, sem deslocamento. O som dos pontos, e o som e a vibração do recorde, seguem o botão de som único das telas do treino (Seção 9.4; D111, que revisa a D60).
- No descanso, a barra de nível de cada grupo do exercício da última série enche com o ganho da série, ao lado do selo da faixa e do ganho ("+20"), em `--duration-level-bar` (US-F10-02). A subida comum aparece na própria barra, com o selo do nível novo, e a região `aria-live="polite"` diz "Peito subiu para o nível 4". A entrada numa faixa (5, 11 e 17) e o nível 20 mostram o selo em tela cheia por `--duration-level-celebration`, sem pedir toque e sem segurar o toque em "Próximo" (`pointer-events: none`). Com `prefers-reduced-motion: reduce`, a barra mostra o fim na hora, o selo não pulsa e a tela cheia só aparece e some.
- A série com algum grupo principal abaixo do melhor nível, fora da janela, tem a marca "↺ ×2" da memória muscular no lugar do "×2", com fundo em gradiente de `--color-game-xp` a `--color-game-xp-2` a 22 % e o texto em `--color-label`, como a `.x2.mem` do protótipo v1. A série mostra uma marca só, na ordem janela, memória muscular, bem-vindo de volta (D65); a região viva diz "20 pontos em dobro pela memória muscular". No descanso, a linha do grupo com memória muscular repete a marca ao lado do ganho, com o nome acessível "Recuperação em dobro" (US-F10-04).
- O treino do dia tem no topo, acima dos cartões dos treinos, a faixa de jogo (`GameStrip`, região "Faixa de jogo"), em cartões de `--color-background-grouped` com `--radius-card`, como a `.game-strip` do protótipo v1 (US-F10-05, D78). O cartão do nível geral mostra só o selo da faixa e o nível (`LevelBadge`, 32 px), com a legenda "nível geral", sem o nome do grupo que limita. O cartão é só de leitura, não é botão, e o toque nele não faz nada (D112, que revisa a D29 e a D68). O nome acessível diz o nível e o máximo ("Nível geral 4 de 20"). Ao lado, o cartão da meta semanal tem o anel das janelas aproveitadas (32 px, traço em `--color-window-open` sobre `--color-fill-strong`, como o `.wring` do protótipo v1), o número "4/6" e a legenda "janelas", com o nome acessível "4 de 6 janelas aproveitadas na semana"; sem meta definida, o cartão não aparece (US-F15b-02, D76).
- Abaixo da faixa de jogo, o treino do dia é uma lista de cartões, um por letra, na ordem do programa, em `--color-background-grouped` com `--radius-card`, padding de 16 px e 12 px entre os cartões (US-F12-02, D115). O cartão inteiro é o botão e abre a folha de começar (Seção 3, princípio 1); não tem seta. Na linha de cima ficam o anel do nível do treino, com 56 px, traço de 5 px em `--color-game-xp` sobre `--color-fill-strong` e a letra no centro, sobre um disco de `--color-fill`; o nome da letra (sem nome, "Treino A"), com "Nível 10" embaixo; e, no sugerido, o rótulo "Sugerida". A linha de baixo é a faixa da janela do treino: o ícone do estado, o texto em `--color-label` e, em janela ou descansando, uma barra de 6 px na cor do estado sobre `--color-fill-strong`. Em janela, "Fecha em 18 h" e a barra do tempo restante, que esvazia até o fechamento; descansando, "Abre em 5 h" e a barra que enche até a abertura; esfriando, "Janela fechou há 2 dias", sem barra; sem janela, "Sem janela ainda", em `--color-label-secondary`, sem ícone nem barra. O tempo usa minutos abaixo de 1 h, horas abaixo de 48 h e dias depois. A letra sem exercícios fica desativada, com "Sem exercícios" no lugar da faixa.
- O nível do treino e a faixa da janela são indicadores com papel: o texto "Nível 10" tem `role="progressbar"` com o nome "Nível 10, 40% até o nível 11", e a barra da faixa tem o nome "Tempo restante da janela" ou "Tempo até abrir". O anel é decorativo. O nome acessível do cartão começa pela letra e diz o nome, o nível, o estado e o tempo da janela e "Sugerida" ("A Superior, nível 10, em janela, fecha em 18 h, Sugerida").
- Com muitos treinos, a tela rola. Ao abrir, a tela rola sem animação, só o necessário para o cartão sugerido ficar inteiro acima da barra de abas, e o mantém assim enquanto a faixa de jogo, os níveis e as janelas chegam e enquanto a sugestão muda. Depois do primeiro toque, roda do mouse ou tecla do atleta, nada rola a tela de novo, nem os tiques do relógio.
- O grupo esfriando mostra o selo de nível sem a cor da faixa, em `--color-window-cooling`, e a barra de nível em listras, como o indicador da janela esfriando; a forma do selo continua a da faixa, e o texto da linha diz "esfriando" (US-F10-03).
- A subida de nível em tela cheia NÃO DEVE pedir toque para fechar: ela some sozinha, para manter um toque por passo (PRD, O5).
- A tela cheia DEVE ficar para a entrada numa faixa de nível e para o nível 20. A subida de nível comum DEVE aparecer na própria barra, com animação e som curtos, para não cansar com subidas frequentes.

### 15.1. Cronômetro do exercício por tempo

- Em exercício por tempo, "Próximo" DEVE iniciar uma contagem regressiva de 3 segundos, com o número em destaque e um sinal sonoro curto por segundo (PRD, US-F03-07; D27).
- O fim da contagem DEVE ter um sinal sonoro distinto, mais agudo, que marca o início da execução.
- A execução DEVE mostrar o tempo restante num anel, como o descanso. Os últimos 3 segundos DEVEM ter um sinal sonoro por segundo e mudar a cor do anel para a cor de atenção.
- O fim da execução DEVE ter um sinal sonoro de fim, distinto dos outros, e DEVE registrar a série e iniciar o descanso sem pedir toque.
- Durante a execução, "Próximo" DEVE encerrar a série antes do fim e registrar o tempo feito. "Cancelar" DEVE voltar à série sem registrar.
- Durante a contagem de 3 segundos, "Próximo" DEVE ficar desativado, para um toque duplo não encerrar a série logo no começo.
- O anel e os números DEVEM bastar sem som: no iPhone, o som da página pode não tocar com o modo silencioso ligado [a confirmar: teste no iPhone durante um treino real].
- A tela DEVERIA ficar acesa durante a contagem, a execução e o descanso, com a Screen Wake Lock API onde o navegador aceitar [a confirmar: suporte em 2026].
- O encerramento antes do fim DEVE registrar o tempo feito: o alvo menos o tempo exibido no anel, com mínimo de 1 s.
- "Cancelar" DEVE existir na contagem e na execução, e DEVE voltar à mesma série sem registrar nada. Um toque em "Próximo" menos de 0,8 s depois de "Cancelar" NÃO DEVE ter efeito.
- O controle da sequência, no topo, DEVE ficar desativado durante a contagem e a execução.
- Os sinais do cronômetro seguem o botão de som único das telas do treino (Seção 9.4, D111). A tela do cronômetro NÃO DEVE ter chave de som própria.
- Os nomes acessíveis DEVEM ser "Contagem para começar" (contagem), "Tempo de execução" (tempo, `timer`) e "Execução restante" (anel, `progressbar`). O início da execução DEVE ser anunciado como "Começou" na região `aria-live="polite"`.
- A volta do segundo plano DEVE resolver a execução pelo relógio: a série vale o alvo, o descanso conta do fim da execução, e nenhum sinal atrasado toca.

### 15.2. Descanso

- O descanso DEVE mostrar o tempo restante em `m:ss`, com números tabulares, no centro de um anel que esvazia até o fim (PRD, US-F05-01).
- O anel DEVE ter o papel `progressbar` e o nome "Descanso restante", com o tempo restante em `aria-valuetext`. O tempo DEVE ter o papel `timer` e o nome "Descanso", fora do `progressbar`, porque os filhos de um `progressbar` são apresentacionais em ARIA.
- O traço do anel DEVE andar sem saltos, com transição linear, e DEVE parar de animar com `prefers-reduced-motion: reduce`.
- Quando a série seguinte é de outro exercício, o descanso DEVE mostrar o rótulo "A seguir" e o nome do exercício. O título continua com o exercício do descanso.
- "Próximo" DEVE ficar ativo durante o descanso. O toque pula o resto do descanso e abre a série seguinte sem registrar.
- Um toque que chega menos de 0,8 s depois de qualquer troca de tela (registro, fim do descanso ou pulo) NÃO DEVE ter efeito.
- O fim do descanso DEVE ter sinal visual na área da série (Seção 15) e DEVE ser anunciado na região `aria-live="polite"`, como "Série 2 de 3" ou "Tríceps na polia, série 1 de 3". O sinal NÃO DEVE depender de som nem de vibração.
- Os 3 últimos segundos do descanso DEVEM ter um sinal sonoro por segundo, distinto dos sinais do cronômetro, e mudar a cor do anel para a cor de atenção (PRD, US-F05-02). A passagem para 0 s não tem sinal sonoro: a série seguinte já tem o sinal visual.
- O descanso pulado por "Próximo" NÃO DEVE tocar sinal. Leitura do relógio mais de 1 s depois da anterior (volta do segundo plano) também não toca.
- Enquanto o atleta segura o anel do descanso, o tempo que falta DEVE cair 3 vezes mais rápido (`REST_FAST_FORWARD_FACTOR`, PRD, US-F05-03). Ao soltar, o descanso DEVE voltar ao ritmo normal a partir do tempo que falta. Os sinais dos 3 últimos segundos tocam também no descanso acelerado.
- O anel do descanso DEVE mostrar o estado pressionado no `pointerdown` (escala de 96 %, sem escala com `prefers-reduced-motion: reduce`). O toque longo NÃO DEVE abrir menu de seleção, lupa nem menu de contexto (`-webkit-touch-callout: none`, sem seleção, `touch-action: none`). O gesto cancelado pelo sistema e a página em segundo plano soltam a pressão.
- A aceleração é só por ponteiro. Pelo teclado, "Próximo" encurta o descanso, porque pula o resto. O anel continua com os papéis `progressbar` e `timer`, sem papel de botão.
- Os sinais do descanso seguem o botão de som único das telas do treino (Seção 9.4, D111). O descanso NÃO DEVE ter chave de som própria.
- A tela DEVERIA ficar acesa durante o descanso, com a Screen Wake Lock API onde o navegador aceitar [a confirmar: suporte no PWA do iPhone em 2026].
- Exercício com descanso de 0 s NÃO DEVE mostrar a tela de descanso.
- A última série da letra NÃO DEVE abrir descanso. A tela DEVE mostrar "Treino concluído" e o botão "Fechar", que volta às letras. "Fechar" DEVE ficar ativo com séries na fila, porque as séries já estão salvas na fila e seguem sozinhas para a API (US-F03-03; `docs/arquitetura/app-web.md`, seção "Fluxo da série com um toque").
- O treino concluído DEVE mostrar o tempo total, os pontos do treino e a posição no período, e a seção "Exercícios feitos": cada exercício com as séries (carga × repetições, ou o tempo) e a carga total, "Carga total · 1.200 kg"; o exercício por tempo mostra "Tempo · 75 s", sem carga total (US-F03-10, D110, D46). "Fechar" DEVE ficar fixo no fim da tela quando o resumo passa da altura da tela.

## 16. Acessibilidade

### 16.1. Leitor de tela

- Todo controle DEVE ter papel e nome acessíveis. O teste de componente consulta por papel (`getByRole`), conforme `apps/ui/CLAUDE.md`.
- O fim do descanso e o registro da série DEVEM ser anunciados por uma região `aria-live="polite"`.

### 16.2. Tamanho de texto e zoom

- A página NÃO DEVE bloquear o zoom (`user-scalable=no` é proibido).
- A tela de treino DEVE continuar usável com o texto a 200 % (WCAG 1.4.4).

### 16.3. Ajuste por arrasto

O critério 2.5.7 das WCAG 2.2 (nível AA) pede uma alternativa de ponteiro único para toda ação feita por arrasto [WCAG22]. O ajuste por arrasto da F04 DEVE ter alternativa por toque.

- **Forma da roda.** Cada valor ajustável (carga, repetições ou tempo) é uma roda: o valor atual em destaque, o valor um passo abaixo em cima e o valor um passo acima embaixo, menores e esmaecidos. Abaixo do mínimo, a posição de cima fica vazia. A roda NÃO DEVE ter texto de instrução.
- **Direção.** Arrastar para cima aumenta o valor e arrastar para baixo diminui (PRD, D51). O valor maior fica embaixo, para entrar no centro acompanhando o dedo. A roda do mouse para cima aumenta.
- **Alternativa por toque.** Os botões "−" e "+" ficam ao lado da roda, com 56 px de altura, e mudam o valor em um passo por toque. O botão "−" fica desativado no mínimo e continua focável. A alternativa não abre teclado e mantém a meta O5.
- **Teclado.** As setas para cima e para a direita aumentam um passo, e as setas para baixo e para a esquerda diminuem.
- **Passos e mínimos.** Carga: passo de 2,5 kg, mínimo de 0 kg. Repetições: passo de 1, mínimo de 1. Tempo: passo de 5 s, mínimo de 1 s. O passo soma ao valor exibido, sem arredondar para um múltiplo.
- **Distância do arrasto.** Um passo vale 22 px de arrasto (`DRAG_STEP_PX`) `[a confirmar no celular]`.
- **Movimento.** Com `prefers-reduced-motion: reduce`, a roda não anima o deslocamento: o valor troca na hora (Seção 15).
- **Acessibilidade.** Cada roda tem papel `spinbutton`, com nome igual ao rótulo, `aria-valuenow`, `aria-valuemin` e `aria-valuetext` por extenso, como "42,5 quilos".

## 17. Estados da interface

| Estado | Regra |
|---|---|
| Carregando | Esqueleto com o formato do conteúdo, sem bloquear a tela inteira |
| Vazio | Mensagem que diz por que está vazio e o que fazer. Exemplo: "Nenhum programa cadastrado. Monte um programa pelo Claude." |
| Sem rede | Indicador discreto de envio pendente, com a contagem de séries na fila |
| Erro | Mensagem com a causa e a ação possível, no texto do PRD quando houver |
| Sucesso | Retorno visual imediato no próprio controle, sem diálogo |

O aviso flutuante (`Toast`) confirma uma ação sem tomar o foco nem o toque. Ele segue estas regras:

- O aviso é uma cápsula de vidro (`.glass`), centralizada na horizontal, acima da área de ação.
- O aviso fica visível por 2,6 s (`--duration-toast`) e sai em até 300 ms.
- A base do aviso fica 16 px acima do topo de "Próximo", que fica a 32 px da borda de baixo: 112 px acima da borda, sem área segura.
- O aviso NÃO DEVE receber toque nem foco. O toque passa para o controle de baixo (`pointer-events: none`), porque um aviso sobre "Próximo" não pode custar um toque.
- O texto do aviso entra numa região `role="status"` montada desde a abertura da tela. O aviso NÃO DEVE repetir um texto que outra região viva já anuncia.
- Quando outra região viva anuncia o mesmo fato, o texto do aviso fica fora da região `role="status"` e fora da árvore de acessibilidade (`aria-hidden="true"`). É o caso do aviso da correção da última série, que a região viva da tela de treino já anuncia.

O texto exibido ao usuário é em português do Brasil (`docs/convencoes/codigo.md`, Seção 3).

## 18. Tokens de design

- Cor, espaço, raio, material, sombra, tipografia e duração DEVEM vir de tokens em CSS custom properties. O código NÃO DEVE usar valor solto que tem token.
- O nome do token é em inglês, em kebab-case, com o prefixo da categoria.

| Categoria | Prefixo | Exemplos |
|---|---|---|
| Cor | `--color-` | `--color-accent`, `--color-label-secondary` |
| Espaço | `--space-` | `--space-4` (4 px), `--space-16` (16 px) |
| Raio | `--radius-` | `--radius-card`, `--radius-sheet` |
| Material | `--material-` | `--material-glass`, `--material-glass-fill` |
| Sombra | `--shadow-` | `--shadow-glass` |
| Tipografia | `--font-` | `--font-size-large-title`, `--font-weight-semibold` |
| Duração | `--duration-` | `--duration-fast`, `--duration-base` |
| Alvo de toque | `--target-` | `--target-min` (44 px), `--target-workout` (56 px) |

Os tokens de espaço, alvo de toque, raio, tipografia e duração ficam no bloco `@theme static` de `apps/ui/src/app/globals.css` (ADR-009). Os tokens de cor, material e sombra mudam com o tema e com o contraste, então ficam no `:root`, com `light-dark(<claro>, <escuro>)` e com os valores de contraste alto em `@media (prefers-contrast: more)`. O app segue `prefers-color-scheme` e não tem chave de tema.

A origem "Protótipo v1" é `docs/prototipo/v1/index.html`, e a origem "Protótipo v3" é `docs/prototipo/v3/index.html`. A origem "Projeto" marca um valor que o protótipo não define. O teste `apps/ui/src/app/globals.spec.ts` lê as tabelas desta seção e confere cada token no `globals.css`: uma divergência entre o documento e o arquivo faz o teste falhar. Os tokens de gamificação e de janela de atividade (Seção 11.1) entram na onda 5.

### 18.1. Cor

Na coluna "Contraste alto", "igual" mantém o valor do tema. Dois valores entre crases são o do tema claro e o do escuro, nessa ordem. Uma referência a outro token troca a cor pelo valor desse token.

| Token | Claro | Escuro | Contraste alto | Papel | Origem |
|---|---|---|---|---|---|
| `--color-background` | `#F2F3F7` | `#06070A` | igual | Fundo da página (camada de conteúdo) | Protótipo v1, `--app-bg` |
| `--color-background-grouped` | `#FFFFFF` | `#171A22` | igual | Caixa de grupo e cartão (Seção 6) | Protótipo v1, `--app-card` |
| `--color-background-elevated` | `#FFFFFF` | `#171A22` | igual | Fundo opaco do vidro e da folha (Seção 12) | Protótipo v1, `--app-card` |
| `--color-label` | `#12151C` | `#F1F3F8` | igual | Texto principal | Protótipo v1, `--fg` |
| `--color-label-secondary` | `#596173` | `#9EA6B6` | igual a `--color-label` | Texto secundário | Protótipo v1, `--fg-2`; contraste alto do Projeto |
| `--color-separator` | `#D8DCE4` | `#272C37` | `#596173` `#9EA6B6` | Divisor e borda de grupo | Protótipo v1, `--line`; contraste alto do Projeto |
| `--color-fill` | `rgba(118,124,140,.14)` | `rgba(140,148,166,.16)` | igual | Fundo de botão secundário, botão de ícone e etiqueta | Protótipo v1, `--fill` |
| `--color-fill-strong` | `rgba(118,124,140,.28)` | `rgba(140,148,166,.30)` | `#596173` `#9EA6B6` | Trilho de progresso, puxador e estado pressionado | Protótipo v1, `--fill-strong`; contraste alto do Projeto |
| `--color-accent` | `#2F55E4` | `#7B96FF` | igual | Só elemento interativo (Seção 11.1) | Protótipo v1, `--accent` |
| `--color-on-accent` | `#FFFFFF` | `#0A0F22` | igual | Texto e ícone sobre a cor de destaque | Protótipo v1, `--accent-fg` |
| `--color-accent-soft` | `rgba(47,85,228,.12)` | `rgba(123,150,255,.16)` | igual | Fundo do valor da roda durante o arrasto e do rótulo "Sugerida" | Protótipo v1, `--accent-soft` |
| `--color-success` | `#1E8A4C` | `#41C47F` | igual | Ícone de série registrada e de envio concluído e marca do treino concluído | Protótipo v1, `--success` |
| `--color-success-soft` | `rgba(30,138,76,.16)` | `rgba(65,196,127,.16)` | igual | Fundo do círculo de treino concluído | Protótipo v1, `.ok-bg` |
| `--color-warning` | `#A86200` | `#F0A63A` | igual | Ícone da pílula de envio pendente, anel e tempo do cronômetro nos últimos 3 s | Protótipo v1, `--warning` |
| `--color-warning-soft` | `rgba(168,98,0,.14)` | `rgba(240,166,58,.14)` | igual | Fundo da pílula da fila de envio | Protótipo v1, `.pill` |
| `--color-danger` | `#C9302C` | `#FF6B62` | igual | Mensagem de erro e ação destrutiva | Protótipo v1, `--danger` |
| `--color-window-open` | `#1A9A3F` | `#3FD16A` | igual | Verde da janela aberta: ícone `Sun` e área da figura do mapa (Seção 11.1). Mede 3,66:1 sobre o cartão claro, 3,30:1 sobre o fundo claro da página e 8,73:1 sobre o cartão escuro | Decisão do PO, 2026-12-24 (issue #117); substitui o ciano do protótipo v1, `--win-open` |
| `--color-window-rest` | `#D4520D` | `#FF8A4C` | igual | Vermelho-alaranjado da janela descansando: ícone `Hourglass` e área da figura do mapa. Mede 4,19:1 sobre o cartão claro, 3,78:1 sobre o fundo claro da página e 7,45:1 sobre o cartão escuro | Decisão do PO, 2026-12-24 (issue #117); substitui o vermelho do protótipo v3, `--win-rest` |
| `--color-window-cooling` | `#0077CC` | `#3FA9F5` | igual | Azul do grupo esfriando: ícone `Snowflake`, selo frio e, com hachura, área da figura, legenda e barra de nível. Mede 4,66:1 sobre o cartão claro, 4,20:1 sobre o fundo claro da página e 6,80:1 sobre o cartão escuro | Decisão do PO, 2026-12-24 (issue #117); substitui o azul-acinzentado do protótipo v1, `--win-cool` |
| `--color-body-base` | `#8A91A1` | `#2A2F3A` | igual | Base da figura do mapa do corpo: contorno entre as placas, cabeça, mãos e pés | Protótipo v3, `--body-base` |
| `--color-body-plate` | `#DFE2E8` | `#404654` | igual | Placa neutra da figura do mapa do corpo: músculo fora do catálogo e grupo fora do programa ou sem janela | Protótipo v3, `--body-plate` |
| `--color-game-record` | `#D1246E` | `#FF5FA2` | igual | Fundo da marca do recorde acesa e do selo "Recorde" (Seção 11.1, US-F18-01) | Protótipo v1, `--game-record` |
| `--color-on-game-record` | `#FFFFFF` | `#0A0F22` | igual | Texto e ícone sobre `--color-game-record`: 5,0:1 no tema claro e 6,7:1 no escuro | Projeto: o branco do protótipo mede 2,8:1 sobre `#FF5FA2` |
| `--color-backdrop` | `rgba(8,10,16,.32)` | `rgba(8,10,16,.32)` | igual | Fundo escurecido atrás da folha | Protótipo v1, `.backdrop` |
| `--color-game-xp` | `#6D3EF0` | `#A78BFA` | igual | Início do gradiente dos pontos (Seção 11.1) | Protótipo v1, `--game-xp` |
| `--color-game-xp-2` | `#D63AA8` | `#F472B6` | igual | Fim do gradiente dos pontos (Seção 11.1) | Protótipo v1, `--game-xp-2` |
| `--color-game-gold` | `#E8A800` | `#E8A800` | igual | Início do gradiente de medalha e ranking (Seção 11.1) | Protótipo v1, `--game-gold` |
| `--color-game-gold-2` | `#FFD34D` | `#FFD34D` | igual | Fim do gradiente de medalha e ranking | Protótipo v1, `--game-gold-2` |
| `--color-game-flame` | `#F2542D` | `#F2542D` | igual | Início do gradiente da sequência de semanas (Seção 11.1) | Protótipo v1, `--game-flame` |
| `--color-game-flame-2` | `#FFB020` | `#FFB020` | igual | Fim do gradiente da sequência de semanas | Protótipo v1, `--game-flame-2` |
| `--color-tier-1` | `#E8AE7A` | `#E8AE7A` | igual | Início do gradiente do selo de bronze, círculo (níveis 1 a 4) | Protótipo v1, `#gg-t1` |
| `--color-tier-1-2` | `#9C5A27` | `#9C5A27` | igual | Fim do gradiente do selo de bronze | Protótipo v1, `#gg-t1` |
| `--color-tier-2` | `#E4E8EF` | `#E4E8EF` | igual | Início do gradiente do selo de prata, escudo (níveis 5 a 10) | Protótipo v1, `#gg-t2` |
| `--color-tier-2-2` | `#8C97AA` | `#8C97AA` | igual | Fim do gradiente do selo de prata | Protótipo v1, `#gg-t2` |
| `--color-tier-3` | `#FFE07A` | `#FFE07A` | igual | Início do gradiente do selo de ouro, hexágono (níveis 11 a 16) | Protótipo v1, `#gg-t3` |
| `--color-tier-3-2` | `#D49500` | `#D49500` | igual | Fim do gradiente do selo de ouro | Protótipo v1, `#gg-t3` |
| `--color-tier-4` | `#6D3EF0` | `#A78BFA` | igual | Início do gradiente do selo violeta, estrela (níveis 17 a 20), igual a `--color-game-xp` | Protótipo v1, `.t4` |
| `--color-tier-4-2` | `#D63AA8` | `#F472B6` | igual | Fim do gradiente do selo violeta, igual a `--color-game-xp-2` | Protótipo v1, `.t4` |
| `--color-on-tier` | `#FFFFFF` | `#FFFFFF` | igual | Número sobre o selo de bronze e o violeta | Protótipo v1, `.lv-badge b` |
| `--color-on-tier-light` | `#2B2410` | `#2B2410` | igual | Número sobre o selo de prata e o de ouro, mais claros | Protótipo v1, `.t2 b`, `.t3 b` |

Regras de uso da cor, além das da Seção 11.1:

- Sucesso e atenção marcam só ícone e indicador. Texto normal usa `--color-label` (Seção 11.3). A exceção é o tempo do cronômetro nos últimos 3 s, em `--color-warning`: é texto grande (4 rem, peso 700) e mede 4,29:1 no tema claro, acima do mínimo de 3:1 do texto grande.
- O estado da janela aparece no ícone de `WindowStateIcon` (Seção 14), em `--color-window-*`, com o texto em `--color-label`. Cada cor mede 3:1 ou mais contra `--color-background-grouped` e contra `--color-background`, nos dois temas, e o `globals.spec.ts` trava os valores e o contraste. Onde o estado pinta uma área, como a figura e a legenda do mapa, o selo frio e a barra de nível, o esfriando tem hachura além da cor.
- O treino do dia não mostra nada por grupo muscular (D115, que substitui a D109 nesta tela): a faixa da janela de cada cartão mostra o estado da janela do treino com o `WindowStateIcon` de 16 px: `Sun` em `--color-window-open` (em janela), `Hourglass` em `--color-window-rest` (descansando) e `Snowflake` em `--color-window-cooling` (esfriando); o treino sem janela não tem ícone. A lista dos grupos do mapa do corpo mostra o mesmo ícone, com 14 px, ao lado do texto do estado, e o detalhe do grupo, com 16 px; o grupo sem janela mantém o círculo neutro em `--color-body-plate`. A forma do ícone separa os estados sem depender da cor, e cada cor mede 3:1 ou mais, porque o ícone é o sinal visual do estado. O nome acessível do cartão do treino e o do grupo trazem o estado (", em janela", ", descansando", ", esfriando").
- O cartão sugerido no treino do dia tem contorno de 2 px em `--color-accent` e o rótulo "Sugerida" em `--color-accent` sobre `--color-accent-soft` (4,99:1 e 4,89:1). Os outros cartões têm o contorno transparente, para o tamanho não mudar. O rótulo "Sugerida" continua, para o destaque não depender só da cor (D113, D115, US-F12-01).
- O texto sobre vidro usa só `--color-label`. O texto secundário sobre vidro mede 3,20:1 no tema claro e 2,49:1 no escuro, abaixo do mínimo.
- O texto de erro sobre `--color-fill` mede 4,30:1 no tema claro, abaixo de 4,5:1. A ação destrutiva da folha usa texto `--color-danger` sobre `--color-background-elevated`, com 5,33:1 no tema claro e 6,24:1 no escuro (EN-S1-03).

### 18.2. Material e sombra

| Token | Claro | Escuro | Papel | Origem |
|---|---|---|---|---|
| `--material-glass` | `blur(22px) saturate(1.7)` | igual | Desfoque do vidro, no `backdrop-filter` | Protótipo v1, `.glass` |
| `--material-glass-fill` | `rgba(252,252,254,.74)` | `rgba(34,37,46,.72)` | Preenchimento do vidro | Protótipo v1, `--glass-fill` |
| `--material-glass-border` | `rgba(255,255,255,.7)` | `rgba(255,255,255,.10)` | Borda de 1 px do vidro | Protótipo v1, `--glass-line` |
| `--material-sheet-fill` | `rgba(255,255,255,.92)` | `rgba(28,31,40,.95)` | Preenchimento da folha | Protótipo v1, `--sheet-fill` |
| `--shadow-glass` | `0 8px 28px rgba(15,20,35,.16)` | igual | Sombra do vidro e da folha | Protótipo v1, `.glass` |

### 18.3. Raio

| Token | Valor | Uso | Origem |
|---|---|---|---|
| `--radius-capsule` | `9999px` | Botão com rótulo e aviso flutuante | Seção 13 |
| `--radius-circle` | `50%` | Botão de ícone e letra | Seção 13 |
| `--radius-card` | `22px` | Caixa de grupo e cartão | Protótipo v1, `.group-box` |
| `--radius-control` | `24px` | Cartão da roda de valor | Protótipo v1, `.adj` |
| `--radius-inner` | `16px` | Área interna concêntrica, como o valor da roda dentro do cartão, e a linha atual e a linha pressionada da sequência do treino | Protótipo v1, `.adj-value` |
| `--radius-sheet` | `39px` | Folha flutuante | Protótipo v1, `.sheet` |
| `--radius-icon` | `22px` | Ícone do app de 84 px | Protótipo v1, `.app-glyph.big` |

### 18.4. Tipografia

Os tamanhos usam `rem` e seguem o Dynamic Type no iPhone (Seção 10.2). O corpo tem 1 rem, e não os 15 px do protótipo.

| Token | Valor | Uso | Origem |
|---|---|---|---|
| `--font-sans` | `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` | Família do app (Seção 10.1) | Projeto |
| `--font-size-large-title` | `2.125rem` | "Heavy Duty" na entrada, título de tela, "Treino concluído" e título da autorização do MCP | Protótipo v1 |
| `--font-size-title-1` | `1.75rem` | Nome do exercício | Protótipo v1 |
| `--font-size-title-2` | `1.375rem` | Título da folha | Protótipo v1 |
| `--font-size-title-3` | `1.25rem` | Valores da última série, valores vizinhos da roda e host da autorização do MCP | Protótipo v1 |
| `--font-size-headline` | `1.0625rem` | Título de linha e número dos pontos das séries | Protótipo v1 |
| `--font-size-body` | `1rem` | Texto corrido | Seção 10.2 |
| `--font-size-callout` | `0.9375rem` | Subtítulo e letra do círculo de 30 px | Protótipo v1 |
| `--font-size-subheadline` | `0.875rem` | Aviso flutuante e metadados | Protótipo v1 |
| `--font-size-footnote` | `0.8125rem` | Rótulo da roda e título de seção, como "Ficaram de fora" | Protótipo v1 |
| `--font-size-button-large` | `1.1875rem` | "Entrar" e "Próximo" | Protótipo v1, `.btn-xl` |
| `--font-size-unit` | `1.125rem` | `kg` e `s` ao lado do número e letra do círculo de 44 px | Protótipo v1 |
| `--font-size-wheel` | `3.5rem` | Valor da roda | Protótipo v1 |
| `--font-size-rest` | `3.75rem` | Tempo no anel do descanso | Protótipo v1 |
| `--font-size-execution` | `4rem` | Tempo da execução | Protótipo v1 |
| `--font-size-countdown` | `7rem` | Contagem de 3 s | Protótipo v1 |
| `--font-size-points` | `2rem` | Pontos da série que sobem do "Próximo" | Protótipo v1, `.float-pts` |
| `--font-weight-regular` | `400` | Texto corrido | Protótipo v1 |
| `--font-weight-semibold` | `600` | Botão, destaque e aviso flutuante | Protótipo v1 |
| `--font-weight-bold` | `700` | Títulos | Protótipo v1 |
| `--font-weight-heavy` | `900` | Número da contagem | Protótipo v1 |
| `--font-tracking-tight` | `-0.02em` | Título grande e números grandes | Protótipo v1 |
| `--font-tracking-title-1` | `-0.015em` | Nome do exercício | Protótipo v1 |
| `--font-tracking-caps` | `0.04em` | Título de seção em caixa alta | Protótipo v1 |
| `--font-leading-none` | `1` | Números grandes | Protótipo v1 |
| `--font-leading-tight` | `1.1` | Título grande | Protótipo v1 |
| `--font-leading-title-1` | `1.15` | Nome do exercício | Protótipo v1 |
| `--font-leading-body` | `1.4` | Texto corrido | Protótipo v1 |

### 18.5. Duração

| Token | Valor | Uso | Origem |
|---|---|---|---|
| `--duration-fast` | `120ms` | Estado pressionado | Protótipo v1, `.btn` e `.step` |
| `--duration-medium` | `150ms` | Volta da roda ao centro | Protótipo v1, `.wheel` |
| `--duration-base` | `300ms` | Entrada e saída da folha e do aviso flutuante, fim do descanso | Seção 15 |
| `--duration-countdown` | `900ms` | Número da contagem de 3 s | Protótipo v1, `.cd-num` |
| `--duration-toast` | `2600ms` | Tempo de exibição do aviso flutuante | Protótipo v1, `toast()` |
| `--duration-points` | `1200ms` | Subida dos pontos da série a partir do "Próximo" | Protótipo v1, `.float-pts` |
| `--duration-level-bar` | `800ms` | Enchimento da barra de nível no descanso | Protótipo v1, `.lv-bar i` |
| `--duration-level-celebration` | `1700ms` | Tela cheia da entrada numa faixa e do nível 20, igual a `LEVEL_CELEBRATION_MS` | Protótipo v1, `levelUp` |
| `--duration-tick` | `250ms` | Transição linear do traço do anel, igual ao passo do relógio (`TICK_MS`) | Projeto |

### 18.6. Espaço e alvo de toque

| Token | Valor | Uso | Origem |
|---|---|---|---|
| `--space-4` | `4px` | Escala de 4 px (Seção 5.3) | Seção 5.3 |
| `--space-8` | `8px` | Escala de 4 px | Seção 5.3 |
| `--space-12` | `12px` | Escala de 4 px | Seção 5.3 |
| `--space-16` | `16px` | Escala de 4 px | Seção 5.3 |
| `--space-20` | `20px` | Escala de 4 px | Seção 5.3 |
| `--space-24` | `24px` | Escala de 4 px | Seção 5.3 |
| `--space-32` | `32px` | Escala de 4 px | Seção 5.3 |
| `--space-40` | `40px` | Escala de 4 px | Seção 5.3 |
| `--space-48` | `48px` | Escala de 4 px | Seção 5.3 |
| `--space-margin-inline` | `var(--space-16)` | Margem lateral fixa no celular | Seção 5.2 |
| `--target-min` | `44px` | Área de toque mínima | Seção 7 |
| `--target-workout` | `56px` | Controles da tela de treino | Seção 7 |
| `--target-large` | `64px` | "Entrar" e "Próximo" | Protótipo v1, `.btn-xl` |
| `--target-gap` | `8px` | Distância entre áreas de toque vizinhas | Seção 7 |

### 18.7. Divergências resolvidas entre o protótipo e as regras

Quando o protótipo e uma regra deste documento divergem, a regra vale e a divergência fica registrada.

| # | Protótipo | Decisão | Motivo |
|---|---|---|---|
| 1 | Corpo de 15 px | Corpo de 1 rem | Seção 10.2 |
| 2 | Espaços fora da escala de 4 px | Arredondados para o valor mais próximo da escala; no empate, para o maior; acima de 48 px, soma de dois tokens | Seção 5.3 |
| 3 | Sem variante de contraste alto | Variante do Projeto na tabela de cor | Seção 11.2 |
| 4 | Ícones próprios em SVG | Lucide (ADR-016) | Seção 14 |
| 5 | Título da entrada em `h2` | `h1` com o mesmo texto | O `h1` do protótipo é o título da página de simulação |
| 6 | Sem área de mensagem na entrada | Região viva com as mensagens do PRD, no estilo de erro | Seção 17 |
| 7 | Tema forçado por `data-theme` | O app segue só `prefers-color-scheme` | Chave de tema seria comportamento novo |
| 8 | Botões da folha com 52 px | 56 px nas folhas abertas na tela de treino | Seção 7 |
| 9 | Atenção e sucesso em texto | Só ícone e indicador; texto em `--color-label` | Seção 11.3 |
| 10 | Nota "O método de autenticação está em aberto" | Chave de acesso, com o botão "Entrar" | ADR-019 |
| 11 | `rem` sobre 16 px | No iPhone, `rem` segue o Dynamic Type | Seção 10.2 |
| 12 | Título de seção "Escolha a letra" | Sem título de seção | Seção 3, princípio 6 |
| 13 | Controle do topo com 44 px | 56 px, com o mesmo visual | Seção 7 |
| 14 | Descanso sem o nome do exercício | O nome fica, como heading de nível 1, no topo | Seção 15.2 |
| 15 | "A seguir" só no `aria-label`, com a seta no lugar do texto | Rótulo "A seguir" visível ao lado da seta | Seção 15.2 |
| 16 | Sem a chave "Som" na tela do celular | Um só botão "Som" no canto superior esquerdo das telas do treino, para o cronômetro, o descanso e o jogo (PRD, D111) | Seções 9.4, 15.1 e 15.2 |
| 17 | Anel da execução em `--success` | Anel em `--color-label`; os últimos 3 s em `--color-warning` | Seção 11.1 (um papel por cor) |
| 18 | Sem animação na passagem para a série seguinte | Animação de fim do descanso, só opacidade com movimento reduzido | Seções 15 e 15.2 |
| 19 | Valores vizinhos da roda com 2,62:1 (claro) e 3,40:1 (escuro) contra o cartão | Ficam como no protótipo, decorativos e fora da árvore de acessibilidade. Registrado para o PO | Seção 16.3 ("menores e esmaecidos"); exceção de texto decorativo da WCAG 1.4.3 |
| 20 | Botão "−" ativo com a carga em 0 kg | "−" desativado no mínimo, com opacidade de 45 % e focável | Seção 16.3 |
| 21 | "Encerrar" da folha da sequência em vermelho sobre preenchimento: 3,90:1 (claro) e 4,23:1 (escuro) | Texto `--color-danger` sobre fundo opaco `--color-background-elevated`: 5,33:1 e 6,24:1 | Seções 11.3 e 18.1 |
| 22 | "Pular" com 44 px | 56 px | Seção 9.4 |
| 23 | Séries iguais do exercício feito agrupadas ("3 × 10 · 42,5 kg") | Uma etiqueta por série, com o número da série, a carga e as repetições ou os segundos | Seção 9.4; US-F03-06 |
| 24 | Etiquetas das séries e pontos também no exercício feito em parte | Lista das séries só no exercício feito | Seção 9.4 |
| 25 | Linha da sequência sem rótulo de estado, só com o círculo | Rótulos "Feito", "Atual", "Por fazer" e "Pulado" visíveis na linha de baixo, com "N de M" | Seção 9.4 e Seção 11.1 (a cor não é o único sinal) |
| 26 | Estados da janela em ciano (`--win-open`), vermelho (`--win-rest`) e azul-acinzentado (`--win-cool`), e círculo colorido na lista do mapa | Verde, vermelho-alaranjado e azul forte, e o ícone do estado (`Sun`, `Hourglass`, `Snowflake`) também na lista e no detalhe do mapa | Decisão do PO, 2026-12-24 (issue #117); Seções 11.1, 14 e 18.1 |

## 19. Verificação geométrica

Afirmações como "centralizado", "sem sobreposição", "cabe numa linha" e "espaçamento igual" DEVEM ter medida, não só captura de tela. A medida usa `getBoundingClientRect()` no Playwright (`e2e/`).

Antes de concluir uma barra de navegação, uma linha de botões ou outra linha de itens repetidos:

1. Meça a distância de centro a centro entre itens vizinhos do mesmo papel. A diferença DEVE ser de até 1 px. Não compare a distância de borda a borda: rótulos de tamanhos diferentes mudam essa distância sem defeito.
2. Meça o centro do contêiner e o centro de cada elemento posicionado à parte (botão flutuante, selo). A diferença DEVE ser de até 1 px.
3. Renderize o rótulo mais longo na largura mais estreita suportada (Projeto: 320 px [a confirmar]). O rótulo NÃO DEVE quebrar nem ser cortado.
4. Meça as áreas de toque. Nenhuma área DEVE ter menos de 44 × 44 px nem se sobrepor a outra.
5. Repita os passos 1 a 4 depois de qualquer mudança de padding, gap, número de colunas ou item novo.

Espaçamento desigual numa linha de itens repetidos é defeito crítico, não detalhe.

## 20. Roteiro de revisão

Para cada tela ou componente do diff, o revisor pergunta:

1. O controle interativo tem área de toque de 44 × 44 px ou mais, e 56 px na tela de treino?
2. O botão preferido se destaca pelo estilo, e a tela tem até 2 botões proeminentes?
3. O vidro fica só na camada de controles, com versão opaca para menos transparência e mais contraste?
4. Cada cor tem um papel só, com variantes clara, escura e de contraste alto?
5. O contraste passa na Seção 11.3?
6. O componente usa tokens, sem valor solto?
7. Os ícones são do conjunto único, com nome acessível quando não têm rótulo?
8. Há medida (Seção 19) para cada afirmação de alinhamento ou espaçamento?
9. O fluxo de treino continua com um toque por passo e sem teclado?

## 21. Referências

### 21.1. Referências normativas

- [RFC2119] Bradner, S., "Key words for use in RFCs to Indicate Requirement Levels", BCP 14, RFC 2119, março de 1997, https://www.rfc-editor.org/info/rfc2119.
- [RFC8174] Leiba, B., "Ambiguity of Uppercase vs Lowercase in RFC 2119 Key Words", BCP 14, RFC 8174, maio de 2017, https://www.rfc-editor.org/info/rfc8174.
- [WCAG22] W3C, "Web Content Accessibility Guidelines (WCAG) 2.2", outubro de 2023, https://www.w3.org/TR/WCAG22/.
- [HIG] Apple, "Human Interface Guidelines", https://developer.apple.com/design/human-interface-guidelines.
- [HIG-BUTTONS] Apple, "Buttons", Human Interface Guidelines, https://developer.apple.com/design/human-interface-guidelines/buttons.
- [HIG-LAYOUT] Apple, "Layout", Human Interface Guidelines, https://developer.apple.com/design/human-interface-guidelines/layout.
- [HIG-BOXES] Apple, "Boxes", Human Interface Guidelines, https://developer.apple.com/design/human-interface-guidelines/boxes.
- [HIG-TABBARS] Apple, "Tab bars", Human Interface Guidelines, https://developer.apple.com/design/human-interface-guidelines/tab-bars.
- [HIG-COLOR] Apple, "Color", Human Interface Guidelines, https://developer.apple.com/design/human-interface-guidelines/color.

### 21.2. Referências informativas

- [APPLE-LG] Apple, "Apple introduces a delightful and elegant new software design", Apple Newsroom, junho de 2025, https://www.apple.com/newsroom/ [a confirmar: URL exata do comunicado].
- [APPLE-FONTS] Apple, "Fonts for Apple platforms", https://developer.apple.com/fonts/. Termos de licença das fontes SF.
- [APPLE-SFSYMBOLS] Apple, "SF Symbols", https://developer.apple.com/sf-symbols/. Termos de licença dos símbolos.
- [IOS27-IMPRENSA] Cobertura de imprensa sobre o Liquid Glass no iOS 27 e no macOS 27, consultada em 2026-11-20. Fonte de terceiros, não substitui o HIG:
  - iDrop News, "iOS 27 & macOS Golden Gate Fix Liquid Glass UI", https://www.idropnews.com/news/apple-fixes-liquid-glass-ios-27-macos-golden-gate/265049/.
  - GSMSpecs, "Apple's Liquid Glass makeover gets a much-needed reality check in iOS 27", https://www.gsmspecs.com/news/ios-27-liquid-glass-update.
  - Wikipedia, "Liquid Glass", https://en.wikipedia.org/wiki/Liquid_Glass.
- [WEBKIT-EDGE] Relatos sobre a cor da barra de status do Safari no iOS 26 com elemento fixo na borda, consultados em 2026-12-22. Fonte de terceiros, não substitui documentação da Apple:
  - Ben Frain, "iOS 26 Safari theme color tab tinting with fixed position elements", https://benfrain.com/ios26-safari-theme-color-tab-tinting-with-fixed-position-elements/.
  - WebKit Bugzilla, relatos do componente Safari sobre o efeito de borda e a cor da barra de status no iOS 26, https://bugs.webkit.org/.

## Apoio de IA

Este documento foi elaborado com apoio de IA e precisa de revisão do PO. Os valores marcados como `[a confirmar]` e as regras do iOS 27 que vêm de imprensa precisam ser conferidos no HIG antes de virar código.
