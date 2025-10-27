# Teste Serasa – E2E com Cypress + Cucumber (Gherkin)

## Prova QA — Respostas dos Itens 1 e 2

Autor: Gabriel Hassenteufel

---

### 1) Cenários de teste para app bancário (premissas + mind map + cenários)

Premissas adotadas
- Autenticação: login por CPF/e-mail + senha e MFA (SMS/e-mail).
- Módulos: Home/Saldo, Extrato, Transferências (PIX/TED), Pagamentos (boleto), Cartões, Configurações.
- Regras gerais: limite diário de transferência; PIX exige chave válida; TED em horário bancário; saldo não negativo; logs/auditoria.
- API padronizada (HTTP/JSON), mensagens de erro amigáveis, acessibilidade básica (labels, contraste, leitor de tela).

Mind map (ASCII)
```
App Bancário
├─ Autenticação
│  ├─ Login (CPF/e-mail + senha)
│  ├─ MFA (SMS/e-mail)
│  └─ Sessão/Expiração
├─ Home
│  ├─ Saldo
│  └─ Atalhos (PIX/TED, Pagamentos, Extrato)
├─ Extrato
│  ├─ Filtro (período, tipo)
│  ├─ Ordenação e totais
│  └─ Exportação (PDF/CSV)
├─ Transferências
│  ├─ PIX (chaves: CPF/e-mail/aleatória/telefone)
│  ├─ TED/DOC (horário bancário)
│  └─ Limites diários + comprovante
├─ Pagamentos
│  ├─ Boleto (linha digitável)
│  └─ Calendário de vencimentos
├─ Cartões
│  ├─ Virtual/Físico
│  ├─ Ajuste de limite
│  └─ Bloqueio/Desbloqueio
└─ Configurações
   ├─ Dados pessoais
   ├─ Segurança (biometria, 2FA)
   └─ Notificações
```

Cenários essenciais (felizes e negativos)
1) Login com credenciais válidas e MFA aprovado – Dado usuário com conta ativa e MFA configurado, quando autentica e confirma o MFA corretamente, então acessa a Home e visualiza o saldo.
2) Bloqueio após tentativas de senha inválida – Após 5 tentativas inválidas, então a conta fica bloqueada por X minutos, mensagem explicativa é exibida e é enviado e-mail de alerta.
3) Visualizar saldo e extrato filtrado por período – Dado usuário autenticado, quando filtra “últimos 30 dias”, então lista ordenada, totais (crédito/débito) corretos e opção de exportar.
4) Transferência PIX bem-sucedida – Dado chave válida, valor ≤ saldo e ≤ limite diário, quando confirma, então débito efetivado, comprovante com ID de transação e extrato atualizado.
5) Transferência PIX negada por saldo insuficiente – Quando o valor é maior que o saldo, então exibir “saldo insuficiente” e não lançar movimentação.
6) Limite diário excedido – Dado somatório já próximo ao limite, quando excede o limite com nova transferência, então erro “limite excedido” e saldo inalterado.
7) TED fora do horário – Quando solicita TED às 22:00, então operação é agendada para o próximo dia útil; status “agendada”; permitir cancelamento até HH:MM.
8) Pagamento de boleto válido – Dado linha digitável válida, quando confirma o pagamento, então sucesso + comprovante; compensação conforme regra (D+0/D+1).
9) Boleto inválido (dígitos/verificador) – Quando linha digitável é inválida, então exibir erro específico e impedir confirmação.
10) Acessibilidade – Foco por teclado, labels de campos, anúncios de erro para leitor de tela (ARIA), contraste AA, textos dinâmicos não quebram layout.
11) Sessão expirada – Após N minutos sem interação, então redirecionar para login preservando intenção (reabrir tela alvo após autenticar).
12) Segurança – Token em Secure/HttpOnly; mascarar dados sensíveis; bloqueio de captura de tela; opção de ocultar saldo.

Observabilidade: logar requestId, status, tempo de resposta, motivo de falhas (saldo/limite/validação), e correlações para reconciliação.

---

### 2) SQL – Consultas solicitadas (modelo exemplificativo)

Modelo relacional (DDL)
```sql
CREATE TABLE Aluno (
  id_aluno   INT PRIMARY KEY,
  nome       VARCHAR(100) NOT NULL
);

CREATE TABLE Professor (
  id_prof    INT PRIMARY KEY,
  nome       VARCHAR(100) NOT NULL
);

CREATE TABLE Disciplina (
  id_disc    INT PRIMARY KEY,
  nome       VARCHAR(100) NOT NULL,
  ano        INT NOT NULL
);

CREATE TABLE Matricula (
  id_aluno   INT NOT NULL,
  id_disc    INT NOT NULL,
  ano        INT NOT NULL,
  PRIMARY KEY (id_aluno, id_disc, ano),
  FOREIGN KEY (id_aluno) REFERENCES Aluno(id_aluno),
  FOREIGN KEY (id_disc)  REFERENCES Disciplina(id_disc)
);

CREATE TABLE Leciona (
  id_prof    INT NOT NULL,
  id_disc    INT NOT NULL,
  PRIMARY KEY (id_prof, id_disc),
  FOREIGN KEY (id_prof) REFERENCES Professor(id_prof),
  FOREIGN KEY (id_disc) REFERENCES Disciplina(id_disc)
);
```

Consultas solicitadas
- 2.1 Alunos matriculados em Cálculo do professor João
```sql
SELECT DISTINCT a.nome
FROM Aluno a
JOIN Matricula m   ON m.id_aluno = a.id_aluno
JOIN Disciplina d  ON d.id_disc  = m.id_disc
JOIN Leciona l     ON l.id_disc  = d.id_disc
JOIN Professor p   ON p.id_prof  = l.id_prof
WHERE d.nome = 'Cálculo'
  AND p.nome = 'João';
```

- 2.2 Quantidade de alunos por disciplina
```sql
SELECT d.nome AS disciplina,
       COUNT(DISTINCT m.id_aluno) AS qtde_alunos
FROM Disciplina d
LEFT JOIN Matricula m ON m.id_disc = d.id_disc
GROUP BY d.nome
ORDER BY d.nome;
```

- 2.3 Disciplinas que todos os professores lecionam
```sql
SELECT d.nome
FROM Disciplina d
JOIN Leciona l ON l.id_disc = d.id_disc
GROUP BY d.id_disc, d.nome
HAVING COUNT(DISTINCT l.id_prof) = (SELECT COUNT(*) FROM Professor);
```

- 2.4 Total de professores
```sql
SELECT COUNT(*) AS total_professores
FROM Professor;
```

- 2.5 Alunos que cursaram de 2000 até 2020
```sql
SELECT DISTINCT a.nome
FROM Aluno a
JOIN Matricula m  ON m.id_aluno = a.id_aluno
WHERE m.ano BETWEEN 2000 AND 2020
ORDER BY a.nome;
```

Observações
- Os nomes das tabelas/campos podem ser adaptados ao seu esquema.
- As consultas usam JOIN explícito, DISTINCT quando há risco de duplicação e GROUP BY estrito.
- O DDL foi pensado para SGBDs comuns (PostgreSQL/MySQL/SQL Server). Ajuste tipos conforme necessário.

---

# Teste Serasa – E2E com Cypress + Cucumber (Gherkin)

Este repositório contém um projeto de testes end‑to‑end utilizando Cypress com Cucumber (Gherkin) e TypeScript, modelado para validar fluxos críticos de negócio (ex.: integração estilo Trello/boards). O objetivo é servir como base de automação de testes para o desafio/avaliação "Teste Serasa".


## Tecnologias
- Cypress 12+ (runner E2E)
- Cucumber/Preprocessor (Gherkin + step definitions em TypeScript)
- TypeScript


## Estrutura do Projeto
```
.
├─ cypress/
│  ├─ e2e/
│  │  └─ trello_e2e.feature        # Cenários Gherkin (Cucumber)
│  ├─ steps/
│  │  └─ trello_e2e.steps.ts       # Step Definitions em TypeScript
│  └─ support/
│     ├─ commands.ts               # Custom commands do Cypress
│     └─ e2e.ts                    # Hooks globais/configurações de suporte
│
├─ cypress.config.ts               # Configuração principal do Cypress
├─ tsconfig.json                   # Configuração do TypeScript
└─ README.md                       # Este arquivo
```


## Pré‑requisitos
- Node.js LTS (>= 18) e npm ou yarn
- Acesso às variáveis de ambiente necessárias (ex.: tokens de API) via arquivo .env quando aplicável


## Instalação
1) Instale as dependências:
- npm install
ou
- yarn

2) Configure variáveis de ambiente (opcional):
- Crie um arquivo `.env` na raiz (se necessário) e defina as chaves/tokens usados nos testes.


## Como executar localmente
Siga os passos abaixo em um ambiente com Node.js 18+:

1) Clonar o repositório
- git clone <URL_DO_REPO>
- cd "o auth1"

2) Instalar dependências
- npm install

3) Configurar variáveis de ambiente (se necessário)
- Copie o arquivo .env de exemplo (se existir) ou crie um novo `.env` na raiz.
- Preencha chaves/tokens exigidos pelos testes (ex.: tokens de API). Exemplo de chaves comuns:
  - TRELLO_API_KEY=
  - TRELLO_TOKEN=

4) Executar os testes
- Modo interativo (abre o Cypress App):
  - npx cypress open
  - Selecione E2E Testing e o navegador desejado; em seguida escolha o arquivo .feature
- Modo headless (linha de comando):
  - npx cypress run
  - Especificar um arquivo/feature:
    - npx cypress run --spec cypress/e2e/trello_e2e.feature
  - Escolher navegador:
    - npx cypress run --browser chrome

5) Artefatos de execução
- Vídeos e screenshots (quando habilitados) são salvos em cypress/videos e cypress/screenshots.

Observações
- Os cenários Gherkin são carregados de `cypress/e2e/**/*.feature` e vinculados aos steps em `cypress/steps/**/*.ts`.
- Caso use variáveis do `.env`, verifique no `cypress.config.ts` como são lidas/injetadas.

## Como Executar
- Abrir o Test Runner interativo do Cypress:
  - npx cypress open
- Rodar em modo headless (CI/CD):
  - npx cypress run

Caso utilize o preprocessor de Cucumber, os testes Gherkin serão coletados a partir de `cypress/e2e/**/*.feature` e vinculados aos steps em `cypress/steps/**/*.ts`.


## Convenções de Especificação (Gherkin)
- Descreva os requisitos de negócio em `.feature` usando:
  - Feature: descrição macro do objetivo de negócio
  - Scenario/Scenario Outline: fluxo específico a validar
  - Steps: Given (contexto), When (ação), Then (resultado)
- Centralize reuso de lógica nos `steps` e `support/commands.ts`.


## Mapa Mental do Fluxo (Texto)
Abaixo um mapa mental textual que explica o fluxo, arquitetura e pontos de atenção do projeto.

- Teste Serasa – Automação E2E
  - Objetivo
    - Garantir que fluxos de usuário e integrações críticas funcionem de ponta a ponta
    - Fornecer feedback rápido em mudanças (CI/CD)
  - Arquitetura de Testes
    - Cypress (runner) + Cucumber (Gherkin)
      - Especificação em linguagem de negócio
      - Steps mapeiam Gherkin -> ações/asserções Cypress
    - TypeScript para tipagem e manutenção
    - Support Layer
      - `commands.ts`: encapsula ações recorrentes (login, setup, requests)
      - `e2e.ts`: hooks globais (before, after), configuração de intercepts
  - Fluxo de Execução (alto nível)
    - Início
      - Carrega variáveis de ambiente (.env)
      - Inicializa Cypress + suporte
    - Seleção de cenários
      - Leitura de `.feature` (ex.: `trello_e2e.feature`)
      - Filtragem por tags (se configurado)
    - Execução dos Steps
      - Given: prepara contexto (mocks/fixtures, autenticação)
      - When: executa ações (navegação, cliques, requests API)
      - Then: verifica resultados (UI visível, respostas HTTP, estado)
    - Finalização
      - Geração de relatórios (screenshots/videos se habilitados)
      - Limpeza (logout, teardown)
  - Fluxo Exemplo (Trello‑like)
    - Given: usuário autenticado/ambiente preparado
    - When: criar um novo board > adicionar lista > adicionar card
    - Then: board exibido, lista presente, card visível com conteúdo correto
  - Boas Práticas
    - Isolar dados de teste (fixtures/factories)
    - Comandos customizados para reduzir duplicação
    - Esperas explícitas via intercepts/asserts (evitar `cy.wait` fixo)
    - Idempotência dos cenários (limpeza/teardown)
    - Tags para organizar smoke/regression
  - Integração Contínua
    - Execução headless em pipelines
    - Artefatos: screenshots, videos, reports (HTML/json)


## Exemplos de Comandos Úteis
- Filtrar por browser: `npx cypress run --browser chrome`
- Rodar só arquivos com padrão: `npx cypress run --spec cypress/e2e/trello_e2e.feature`
- Gravar vídeo: padrão no `run` (habilitar/ajustar em `cypress.config.ts`)


## Troubleshooting
- Erros de tipagem: verifique `tsconfig.json` e versões de @types do Cypress
- Variáveis não reconhecidas: conferir `.env` e carregamento no `cypress.config.ts`
- Flakiness: prefira intercepts (`cy.intercept`) e asserts de estado ao invés de waits fixos


## Roadmap (sugestão)
- Adicionar tags Gherkin (@smoke, @regression)
- Relatórios integrados (cucumber JSON + html reporter)
- Parallelization no CI
- Mocks/fixtures robustos e data‑seeding


## Licença
Uso interno para avaliação/desafio técnico.
