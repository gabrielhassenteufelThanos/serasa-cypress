import { Given, When, Then } from "@badeball/cypress-cucumber-preprocessor";
import { makeBodyOAuth, signAsHeader } from "../support/commands";

type Mem = { boardId?: string; listId?: string; cardId?: string; };
const mem: Mem = {};
const boardName = Cypress.env("BOARD_NAME");

Given("que eu crio um board no Trello", () => {
  const method = "POST";
  const url = `${Cypress.config("baseUrl")}/boards`;
  const business = { name: boardName, defaultLists: "true" };

  makeBodyOAuth(method, url, business).then((oauthBody) => {
    cy.request({
      method,
      url,
      form: true,
      body: { ...business, ...oauthBody },
    }).then((resp) => {
      expect(resp.status).to.eq(200);
      mem.boardId = resp.body.id;
    });
  });
});

Then("o board deve estar criado e eu guardo seu id", () => {
  expect(mem.boardId).to.be.a("string");
  Cypress.env("boardId", mem.boardId);
});

Given("que eu possuo um board previamente criado", () => {
  mem.boardId = mem.boardId || Cypress.env("boardId");
  expect(mem.boardId).to.be.a("string");
});

Given("eu pego o id da primeira lista desse board", () => {
  const method = "GET";
  const url = `${Cypress.config("baseUrl")}/boards/${mem.boardId}/lists`;

  signAsHeader(method, url).then((authHeader) => {
    cy.request({
      method,
      url,
      headers: { ...authHeader, Accept: "application/json" },
    }).then((resp) => {
      expect(resp.status).to.eq(200);
      mem.listId = resp.body[0].id;
    });
  });
});

Then("a lista deve estar definida e eu guardo seu id", () => {
  expect(mem.listId).to.be.a("string");
  Cypress.env("listId", mem.listId);
});

Given("que eu possuo uma lista previamente definida", () => {
  mem.listId = mem.listId || Cypress.env("listId");
  expect(mem.listId).to.be.a("string");
});


When("eu crio um card nessa lista", () => {
  const method = "POST";
  const url = `${Cypress.config("baseUrl")}/cards`;
  const business = { idList: mem.listId!, name: "Card via Cypress", desc: "Criado automaticamente" };

  makeBodyOAuth(method, url, business).then((oauthBody) => {
    cy.request({
      method,
      url,
      form: true,
      body: { ...business, ...oauthBody },
    }).then((resp) => {
      expect(resp.status).to.eq(200);
      mem.cardId = resp.body.id;
    });
  });
});

Then("o card deve ser criado e eu guardo seu id", () => {
  expect(mem.cardId).to.be.a("string");
  Cypress.env("cardId", mem.cardId);
});

Given("que eu possuo um card previamente criado", () => {
  mem.cardId = mem.cardId || Cypress.env("cardId");
  expect(mem.cardId).to.be.a("string");
});

When("eu deleto o card", () => {
  const method = "DELETE";
  const url = `${Cypress.config("baseUrl")}/cards/${mem.cardId}`;

  makeBodyOAuth(method, url, {}).then((oauthBody) => {
    cy.request({
      method,
      url,
      form: true,
      body: { ...oauthBody },
      failOnStatusCode: false,
    }).then((resp) => {
      expect([200, 204]).to.include(resp.status);
    });
  });
});

Then("o card deve ser removido com sucesso", () => {
  const method = "GET";
  const url = `${Cypress.config("baseUrl")}/cards/${mem.cardId}`;

  signAsHeader(method, url).then((authHeader) => {
    cy.request({
      method,
      url,
      headers: { ...authHeader },
      failOnStatusCode: false,
    }).then((resp) => {
      expect([400, 401, 403, 404]).to.include(resp.status);
    });
  });
});

When("eu deleto o board", () => {
  const method = "DELETE";
  const url = `${Cypress.config("baseUrl")}/boards/${mem.boardId}`;

  makeBodyOAuth(method, url, {}).then((oauthBody) => {
    cy.request({
      method,
      url,
      form: true,
      body: { ...oauthBody },
      failOnStatusCode: false,
    }).then((resp) => {
      expect([200, 204]).to.include(resp.status);
    });
  });
});

Then("o board deve ser removido com sucesso", () => {
  const method = "GET";
  const url = `${Cypress.config("baseUrl")}/boards/${mem.boardId}`;

  signAsHeader(method, url).then((authHeader) => {
    cy.request({
      method,
      url,
      headers: { ...authHeader },
      failOnStatusCode: false,
    }).then((resp) => {
      expect([400, 401, 403, 404]).to.include(resp.status);
    });
  });
});
