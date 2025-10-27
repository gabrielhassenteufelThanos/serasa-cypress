# Prova QA — Teste 1 e Teste 2 (Arquivo Único)

Autor: Gabriel Hassenteufel

---

## Teste 1 — Cenários de teste para app bancário (com premissas + mind map ASCII)

### Premissas adotadas
- Autenticação: login por CPF/e-mail + senha e MFA (SMS/e-mail).
- Módulos: **Home/Saldo**, **Extrato**, **Transferências (PIX/TED)**, **Pagamentos (boleto)**, **Cartões**, **Configurações**.
- Regras gerais: limite diário de transferência; PIX exige chave válida; TED em horário bancário; saldo não negativo; logs/auditoria.
- API padronizada (HTTP/JSON), mensagens de erro amigáveis, acessibilidade básica (labels, contraste, leitor de tela).

### Mind map (ASCII)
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

### Cenários essenciais (felizes e negativos)

1) **Login com credenciais válidas e MFA aprovado**  
**Dado** usuário com conta ativa e MFA configurado, **quando** autentica e confirma o MFA corretamente, **então** acessa a Home e visualiza o saldo.

2) **Bloqueio após tentativas de senha inválida**  
Após 5 tentativas inválidas, **então** a conta fica bloqueada por X minutos, mensagem explicativa é exibida e é enviado e-mail de alerta.

3) **Visualizar saldo e extrato filtrado por período**  
**Dado** usuário autenticado, **quando** filtra “últimos 30 dias”, **então** lista ordenada, totais (crédito/débito) corretos e opção de exportar.

4) **Transferência PIX bem-sucedida**  
**Dado** chave válida, valor ≤ saldo e ≤ limite diário, **quando** confirma, **então** débito efetivado, comprovante com ID de transação e extrato atualizado.

5) **Transferência PIX negada por saldo insuficiente**  
**Quando** o valor é maior que o saldo, **então** exibir “saldo insuficiente” e **não** lançar movimentação.

6) **Limite diário excedido**  
**Dado** somatório já próximo ao limite, **quando** excede o limite com nova transferência, **então** erro “limite excedido” e saldo inalterado.

7) **TED fora do horário**  
**Quando** solicita TED às 22:00, **então** operação é **agendada** para o próximo dia útil; status “agendada”; permitir cancelamento até HH:MM.

8) **Pagamento de boleto válido**  
**Dado** linha digitável válida, **quando** confirma o pagamento, **então** sucesso + comprovante; compensação conforme regra (D+0/D+1).

9) **Boleto inválido (dígitos/verificador)**  
**Quando** linha digitável é inválida, **então** exibir erro específico e impedir confirmação.

10) **Acessibilidade**  
Foco por teclado, labels de campos, anúncios de erro para leitor de tela (ARIA), contraste AA, textos dinâmicos não quebram layout.

11) **Sessão expirada**  
Após N minutos sem interação, **então** redirecionar para login preservando intenção (reabrir tela alvo após autenticar).

12) **Segurança**  
Token em Secure/HttpOnly; mascarar dados sensíveis; bloqueio de captura de tela (FLAG_SECURE no Android); opção de ocultar saldo.

> Observabilidade: logar `requestId`, status, tempo de resposta, motivo de falhas (saldo/limite/validação), e correlações para reconciliação.

---

## Teste 2 — SQL (modelo, dados de exemplo e consultas)

### Modelo relacional (DDL)
```sql
-- Alunos, Professores, Disciplinas, Matrículas e relação de docência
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

-- Matricula liga Aluno e Disciplina no ano correspondente
CREATE TABLE Matricula (
  id_aluno   INT NOT NULL,
  id_disc    INT NOT NULL,
  ano        INT NOT NULL,
  PRIMARY KEY (id_aluno, id_disc, ano),
  FOREIGN KEY (id_aluno) REFERENCES Aluno(id_aluno),
  FOREIGN KEY (id_disc)  REFERENCES Disciplina(id_disc)
);

-- Leciona liga Professor e Disciplina
CREATE TABLE Leciona (
  id_prof    INT NOT NULL,
  id_disc    INT NOT NULL,
  PRIMARY KEY (id_prof, id_disc),
  FOREIGN KEY (id_prof) REFERENCES Professor(id_prof),
  FOREIGN KEY (id_disc) REFERENCES Disciplina(id_disc)
);
```

### Dados de exemplo (DML)
```sql
INSERT INTO Aluno (id_aluno, nome) VALUES
(1, 'Ana'), (2, 'Bruno'), (3, 'Carla'), (4, 'Diego'), (5, 'Eva');

INSERT INTO Professor (id_prof, nome) VALUES
(10, 'João'), (11, 'Marina'), (12, 'Paulo');

INSERT INTO Disciplina (id_disc, nome, ano) VALUES
(100, 'Cálculo', 2019),
(101, 'Álgebra Linear', 2020),
(102, 'Estruturas de Dados', 2018),
(103, 'Banco de Dados', 2020);

INSERT INTO Leciona (id_prof, id_disc) VALUES
(10, 100), -- João leciona Cálculo
(10, 101), -- João leciona Álgebra Linear
(11, 102), -- Marina leciona ED
(12, 103); -- Paulo leciona BD

INSERT INTO Matricula (id_aluno, id_disc, ano) VALUES
(1, 100, 2019), (2, 100, 2019), (3, 100, 2019), -- Cálculo
(1, 101, 2020), (4, 101, 2020),
(2, 102, 2018),
(3, 103, 2020), (5, 103, 2020);
```

### Consultas solicitadas

**2.1 Listar o nome de todos os alunos matriculados na disciplina Cálculo do professor João**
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

**2.2 Exibir a quantidade de alunos por disciplina**
```sql
SELECT d.nome AS disciplina,
       COUNT(DISTINCT m.id_aluno) AS qtde_alunos
FROM Disciplina d
LEFT JOIN Matricula m ON m.id_disc = d.id_disc
GROUP BY d.nome
ORDER BY d.nome;
```

**2.3 Listar as disciplinas que todos os professores lecionam (divisão relacional)**
```sql
SELECT d.nome
FROM Disciplina d
JOIN Leciona l ON l.id_disc = d.id_disc
GROUP BY d.id_disc, d.nome
HAVING COUNT(DISTINCT l.id_prof) = (SELECT COUNT(*) FROM Professor);
```

**2.4 Exibir o total de professores**
```sql
SELECT COUNT(*) AS total_professores
FROM Professor;
```

**2.5 Listar todos os alunos que cursaram alguma disciplina de 2000 até 2020**
```sql
SELECT DISTINCT a.nome
FROM Aluno a
JOIN Matricula m  ON m.id_aluno = a.id_aluno
WHERE m.ano BETWEEN 2000 AND 2020
ORDER BY a.nome;
```
> Se preferir usar o ano da tabela `Disciplina`, troque o WHERE para `d.ano BETWEEN 2000 AND 2020` com `JOIN Disciplina d`.

---