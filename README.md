# Convite de formatura — site e confirmações

Site responsivo para divulgar a formatura de Kleiton Oliveira Lanes e receber
confirmações de presença ou avisos de ausência, incluindo acompanhantes. As
respostas são processadas por um Google Apps Script e organizadas em uma
planilha Google.

## Informações do evento

- **Formatura:** 6 de março de 2027, às 21h.
- **Local:** Piquete da Família Missioneira, dentro da ABCTG.
- **Prazo para responder:** 26/02/2027.

## Funcionalidades

- Convite adaptável a celulares e telas maiores, com informações do evento,
  foto do formando e localização.
- Foto 1024 × 1024 carregada em WebP, reduzida de aproximadamente 407 KB para
  42 KB (cerca de 90% menor); o JPEG original é mantido como alternativa.
- Botões separados para confirmar presença e avisar ausência.
- Formulário inicialmente fechado, aberto em modal ao clicar em um dos botões,
  com fundo escurecido e desfocado, nome principal e campos opcionais para
  acompanhantes.
- Mensagem de sucesso específica para presença ou ausência. O modal volta ao
  formulário e fecha automaticamente após 7 segundos.
- Cada nome enviado recebe o status escolhido. Uma nova resposta pode mudar o
  status de uma pessoa sem alterar o status de quem não foi incluído no envio.
- Nomes repetidos dentro do mesmo envio são consolidados, considerando
  diferenças de maiúsculas, acentos e espaços.
- Proteção contra gravação de nomes como fórmulas na planilha.
- Não há sons, confetes ou fogos de artifício.

## Estrutura dos arquivos

| Arquivo | Responsabilidade |
| --- | --- |
| [`index.html`](./index.html) | Estrutura do convite, formulário, modal de confirmação e mapa. |
| [`script.js`](./script.js) | Interações da página, validação do formulário e comunicação com o Apps Script. |
| [`styles.css`](./styles.css) | Estilos próprios do projeto e detalhes visuais complementares. |
| [`Code.gs`](./Code.gs) | Backend Google Apps Script que valida e grava as respostas. |
| [`image/Perfil.webp`](./image/Perfil.webp) | Versão otimizada da foto, usada primeiro pelo site. |
| [`image/Perfil.jpeg`](./image/Perfil.jpeg) | Foto original, usada como alternativa se o WebP não carregar. |

O site não possui etapa de compilação nem dependências locais via npm. Os
arquivos HTML, CSS, JavaScript e imagem podem ser publicados em uma hospedagem
estática, mantendo a estrutura e a capitalização dos nomes dos arquivos.

## Tecnologias e integrações

- **HTML5:** conteúdo, formulário e estrutura acessível.
- **CSS3:** estilos próprios e responsividade.
- **JavaScript no navegador:** modal, campos de acompanhantes, mensagens e
  envio das respostas.
- **Tailwind CSS via CDN:** classes utilitárias usadas na interface.
- **Google Fonts:** fontes Inter, Playfair Display e Great Vibes.
- **Google Maps:** link para abrir o local e mapa incorporado na página.
- **Google Apps Script Web App:** recebe os envios HTTP POST do formulário.
- **Google Sheets**, através dos serviços integrados do Apps Script: armazena e
  atualiza as listas. O projeto não chama diretamente a API REST do Sheets.

Tailwind CSS, Google Fonts e o mapa são carregados de serviços externos e
precisam de conexão com a internet. Não são necessárias chaves de API para as
integrações implementadas.

## Como o envio funciona

1. O formulário coleta `nomePrincipal`, `acompanhantes` e `responseType`
   (`present` ou `absent`).
2. O navegador envia esses dados, junto de um `requestId` único, por um
   formulário oculto direcionado a um iframe.
3. O `doPost` em `Code.gs` valida o envio, obtém a planilha configurada e usa
   um bloqueio do Apps Script para evitar gravações concorrentes.
4. O backend normaliza os nomes para encontrar a pessoa correspondente e
   atualiza somente os nomes recebidos. O status mais recente determina em qual
   lista cada pessoa fica.
5. A resposta retorna ao navegador por `postMessage`. O site confere a origem,
   o `requestId` e a versão do Web App antes de mostrar o sucesso.

O backend remove duplicatas dentro do próprio envio. Já nomes que constam em
envios anteriores são atualizados, não bloqueados. Espaços extras, diferenças
entre maiúsculas e minúsculas e acentos são ignorados na comparação.

## Planilha de respostas

O Apps Script usa as **duas primeiras abas** da planilha:

1. **Confirmados** — pessoas que comparecerão.
2. **Não Comparecerão** — pessoas que avisaram ausência.

As abas são renomeadas para esses nomes. Se a planilha ainda não tiver uma
segunda aba, o script a cria. Cada aba contém as colunas:

| Coluna | Conteúdo |
| --- | --- |
| `Nome Completo` | Nome da pessoa. |
| `Data/Hora da resposta` | Data e hora da última resposta daquela pessoa. |

O status é representado pela aba em que o nome aparece. Ao mudar de resposta, a
pessoa é movida para a lista correspondente. As demais pessoas não mencionadas
no envio mantêm seus status.

O script também reconhece formatos legados de respostas na primeira aba. Na
primeira gravação, lê esses registros e reconstrói as duas listas atuais. Se o
histórico legado não tiver uma coluna `Resposta`, as respostas antigas são
consideradas confirmações. Abas além das duas primeiras não são apagadas
automaticamente; confira-as manualmente se quiser remover dados antigos.

## Configuração e publicação

### 1. Configurar o Apps Script

1. Crie ou abra o projeto do Google Apps Script associado à planilha.
2. Copie o conteúdo de [`Code.gs`](./Code.gs) para o editor do Apps Script.
3. Em **Configurações do projeto → Propriedades do script**, crie a propriedade:
   - **Nome:** `SPREADSHEET_ID`
   - **Valor:** ID da planilha que receberá as respostas.
4. Salve o projeto e crie uma implantação do tipo **Web app**.
5. Para receber respostas de convidados sem login, configure a execução como o
   proprietário do script e o acesso para qualquer pessoa. Como o endpoint
   aceita envios públicos, proteja o acesso de edição à planilha e ao projeto.
6. Publique uma nova versão sempre que alterar o Apps Script.

O ID da planilha não fica no JavaScript público do site: ele é lido da
propriedade `SPREADSHEET_ID` no Apps Script. As pessoas com acesso de edição ao
projeto ainda podem ver essa propriedade.

### 2. Conectar o site ao Web App

Em `script.js`, configure `APPS_SCRIPT_URL` com a URL `/exec` da implantação.
O valor atual de `EXPECTED_WEB_APP_VERSION` deve corresponder a
`WEB_APP_VERSION` em `Code.gs` (`rsvp-status-tabs-v1`). Se criar uma nova
implantação em vez de atualizar a existente, atualize também a URL no site.

Uma implantação desatualizada é rejeitada pelo navegador com uma mensagem
específica, em vez de apresentar um sucesso incorreto.

### 3. Publicar os arquivos do site

Publique `index.html`, `script.js`, `styles.css` e a pasta `image` em qualquer
hospedagem estática. Preserve os caminhos e a capitalização, especialmente
`image/Perfil.webp` e `image/Perfil.jpeg`. Os parâmetros `?v=` nos links dos
arquivos CSS e JavaScript servem para invalidar o cache após alterações.

## Privacidade e segurança

- O nome das pessoas é enviado ao Apps Script e armazenado na planilha como
  texto. **Os nomes não são criptografados**; restrinja o compartilhamento da
  planilha a quem realmente precisa acessá-la.
- Nomes iniciados por `=`, `+`, `-` ou `@` recebem um prefixo para serem
  gravados como texto literal, evitando que sejam interpretados como fórmulas.
- O ID da planilha é mantido nas propriedades do Apps Script, não no código
  público do navegador.
- O `requestId`, a origem das mensagens e a versão do backend são conferidos
  para correlacionar a resposta com o envio atual. Essas verificações não
  substituem as permissões do Google nem adicionam autenticação ao endpoint.
- O Web App não implementa CAPTCHA ou limitação de tentativas; considere esse
  aspecto ao manter o endpoint público.

## Roteiro de teste manual

Use uma planilha de teste e confira estes casos antes de divulgar uma nova
implantação:

1. Envie uma confirmação e verifique se os nomes aparecem em `Confirmados`.
2. Registre uma ausência e verifique se os nomes aparecem em
   `Não Comparecerão`.
3. Mude a resposta de uma pessoa e confirme que ela migra de aba sem alterar
   quem não foi informado no novo envio.
4. Envie nomes com diferenças de acento, caixa ou espaços para confirmar que
   cada pessoa aparece uma única vez.
5. Verifique no navegador o retorno de sucesso e os avisos de erro ou versão
   desatualizada.

## Verificações locais

Não há uma suíte de testes automatizada configurada. É possível verificar a
sintaxe do JavaScript com Node.js:

```powershell
node --check .\script.js
```

Para conferir a sintaxe de `Code.gs` fora do editor do Apps Script:

```powershell
Get-Content -Raw .\Code.gs | node --check
```

Essas verificações não substituem um teste de ponta a ponta com uma planilha de
teste e a implantação real do Web App.
