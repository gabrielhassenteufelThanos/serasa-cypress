Feature: Trello - Crud de Boards, Lists e Cards via API 

  @1
  Scenario: Criar um board e armazenar seu id
    Given que eu crio um board no Trello
    Then o board deve estar criado e eu guardo seu id

  @2
  Scenario: Obter a primeira lista do board e armazenar seu id
    Given que eu possuo um board previamente criado
    And eu pego o id da primeira lista desse board
    Then a lista deve estar definida e eu guardo seu id

  @3
  Scenario: Criar um card na lista e armazenar seu id
    Given que eu possuo uma lista previamente definida
    When eu crio um card nessa lista
    Then o card deve ser criado e eu guardo seu id

  @4
  Scenario: Deletar o card criado anteriormente
    Given que eu possuo um card previamente criado
    When eu deleto o card
    Then o card deve ser removido com sucesso

  @5
  Scenario: Deletar o board criado anteriormente
    Given que eu possuo um board previamente criado
    When eu deleto o board
    Then o board deve ser removido com sucesso
