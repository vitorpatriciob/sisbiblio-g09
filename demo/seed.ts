// Fictional example clients and contact data for the academic demonstration.
export const initialData = {
  "clients": [
    {
      "id": "c-rafael",
      "name": "Rafael Lima",
      "cpf": "45678912364",
      "email": "rafael@exemplo.com",
      "phone": "(61) 99678-0606",
      "archived": false,
      "createdAt": "2026-11-25T00:27:25.962Z"
    },
    {
      "id": "c-beatriz",
      "name": "Beatriz Santos",
      "cpf": "32165498791",
      "email": "beatriz@exemplo.com",
      "phone": "(61) 99567-0505",
      "archived": false,
      "createdAt": "2026-11-24T00:27:25.962Z"
    },
    {
      "id": "c-pedro",
      "name": "Pedro Oliveira",
      "cpf": "98765432100",
      "email": "pedro@exemplo.com",
      "phone": "(61) 99456-0404",
      "archived": false,
      "createdAt": "2026-11-23T00:27:25.962Z"
    },
    {
      "id": "c-marina",
      "name": "Marina Costa",
      "cpf": "12345678909",
      "email": "marina@exemplo.com",
      "phone": "(61) 99345-0303",
      "archived": false,
      "createdAt": "2026-11-22T00:27:25.962Z"
    },
    {
      "id": "c-lucas",
      "name": "Lucas Almeida",
      "cpf": "11144477735",
      "email": "lucas@exemplo.com",
      "phone": "(61) 99234-0202",
      "archived": false,
      "createdAt": "2026-11-21T00:27:25.962Z"
    },
    {
      "id": "c-ana",
      "name": "Ana Carolina Silva",
      "cpf": "52998224725",
      "email": "ana@exemplo.com",
      "phone": "(61) 99123-0101",
      "archived": false,
      "createdAt": "2026-11-20T00:27:25.962Z"
    }
  ],
  "works": [
    {
      "id": "w-leituras",
      "title": "Leituras & Ideias",
      "author": "Edição de exemplo",
      "type": "revista",
      "publisher": "",
      "year": null,
      "category": "Cultura",
      "description": "Registro de exemplo para explorar o acervo do SisBiblio.",
      "coverColor": "#637553",
      "archived": false,
      "createdAt": "2026-11-30T00:27:25.962Z",
      "items": [
        {
          "id": "w-leituras-1",
          "code": "REV-0008-01",
          "status": "available",
          "reason": null
        },
        {
          "id": "w-leituras-2",
          "code": "REV-0008-02",
          "status": "available",
          "reason": null
        }
      ]
    },
    {
      "id": "w-ciencia",
      "title": "Ciência Hoje",
      "author": "Diversos autores",
      "type": "revista",
      "publisher": "",
      "year": null,
      "category": "Ciência",
      "description": "Registro de exemplo para explorar o acervo do SisBiblio.",
      "coverColor": "#5a7e84",
      "archived": false,
      "createdAt": "2026-11-29T00:27:25.962Z",
      "items": [
        {
          "id": "w-ciencia-1",
          "code": "REV-0007-01",
          "status": "loaned",
          "reason": null
        }
      ]
    },
    {
      "id": "w-cortico",
      "title": "O Cortiço",
      "author": "Aluísio Azevedo",
      "type": "livro",
      "publisher": "",
      "year": null,
      "category": "Literatura brasileira",
      "description": "Registro de exemplo para explorar o acervo do SisBiblio.",
      "coverColor": "#b27d47",
      "archived": false,
      "createdAt": "2026-11-28T00:27:25.962Z",
      "items": [
        {
          "id": "w-cortico-1",
          "code": "LIV-0006-01",
          "status": "available",
          "reason": null
        },
        {
          "id": "w-cortico-2",
          "code": "LIV-0006-02",
          "status": "available",
          "reason": null
        }
      ]
    },
    {
      "id": "w-alienista",
      "title": "O Alienista",
      "author": "Machado de Assis",
      "type": "livro",
      "publisher": "",
      "year": null,
      "category": "Literatura brasileira",
      "description": "Registro de exemplo para explorar o acervo do SisBiblio.",
      "coverColor": "#765968",
      "archived": false,
      "createdAt": "2026-11-27T00:27:25.962Z",
      "items": [
        {
          "id": "w-alienista-1",
          "code": "LIV-0005-01",
          "status": "available",
          "reason": null
        },
        {
          "id": "w-alienista-2",
          "code": "LIV-0005-02",
          "status": "available",
          "reason": null
        },
        {
          "id": "w-alienista-3",
          "code": "LIV-0005-03",
          "status": "available",
          "reason": null
        }
      ]
    },
    {
      "id": "w-capitaes",
      "title": "Capitães da Areia",
      "author": "Jorge Amado",
      "type": "livro",
      "publisher": "",
      "year": null,
      "category": "Literatura brasileira",
      "description": "Registro de exemplo para explorar o acervo do SisBiblio.",
      "coverColor": "#2b5367",
      "archived": false,
      "createdAt": "2026-11-26T00:27:25.962Z",
      "items": [
        {
          "id": "w-capitaes-1",
          "code": "LIV-0004-01",
          "status": "available",
          "reason": null
        },
        {
          "id": "w-capitaes-2",
          "code": "LIV-0004-02",
          "status": "available",
          "reason": null
        }
      ]
    },
    {
      "id": "w-estrela",
      "title": "A Hora da Estrela",
      "author": "Clarice Lispector",
      "type": "livro",
      "publisher": "",
      "year": null,
      "category": "Literatura brasileira",
      "description": "Registro de exemplo para explorar o acervo do SisBiblio.",
      "coverColor": "#b79d58",
      "archived": false,
      "createdAt": "2026-11-25T00:27:25.962Z",
      "items": [
        {
          "id": "w-estrela-1",
          "code": "LIV-0003-01",
          "status": "available",
          "reason": null
        },
        {
          "id": "w-estrela-2",
          "code": "LIV-0003-02",
          "status": "available",
          "reason": null
        }
      ]
    },
    {
      "id": "w-memorias",
      "title": "Memórias Póstumas de Brás Cubas",
      "author": "Machado de Assis",
      "type": "livro",
      "publisher": "",
      "year": null,
      "category": "Literatura brasileira",
      "description": "Registro de exemplo para explorar o acervo do SisBiblio.",
      "coverColor": "#aa6249",
      "archived": false,
      "createdAt": "2026-11-24T00:27:25.962Z",
      "items": [
        {
          "id": "w-memorias-1",
          "code": "LIV-0002-01",
          "status": "loaned",
          "reason": null
        },
        {
          "id": "w-memorias-2",
          "code": "LIV-0002-02",
          "status": "available",
          "reason": null
        },
        {
          "id": "w-memorias-3",
          "code": "LIV-0002-03",
          "status": "available",
          "reason": null
        }
      ]
    },
    {
      "id": "w-dom",
      "title": "Dom Casmurro",
      "author": "Machado de Assis",
      "type": "livro",
      "publisher": "",
      "year": null,
      "category": "Literatura brasileira",
      "description": "Registro de exemplo para explorar o acervo do SisBiblio.",
      "coverColor": "#476a58",
      "archived": false,
      "createdAt": "2026-11-23T00:27:25.962Z",
      "items": [
        {
          "id": "w-dom-1",
          "code": "LIV-0001-01",
          "status": "loaned",
          "reason": null
        },
        {
          "id": "w-dom-2",
          "code": "LIV-0001-02",
          "status": "loaned",
          "reason": null
        }
      ]
    }
  ],
  "loans": [
    {
      "id": "l-memorias",
      "clientId": "c-beatriz",
      "itemId": "w-memorias-1",
      "workId": "w-memorias",
      "borrowedAt": "2026-12-09T00:27:25.962Z",
      "returnedAt": null
    },
    {
      "id": "l-ciencia",
      "clientId": "c-pedro",
      "itemId": "w-ciencia-1",
      "workId": "w-ciencia",
      "borrowedAt": "2026-12-08T00:27:25.962Z",
      "returnedAt": null
    },
    {
      "id": "l-dom-2",
      "clientId": "c-lucas",
      "itemId": "w-dom-2",
      "workId": "w-dom",
      "borrowedAt": "2026-12-07T00:27:25.962Z",
      "returnedAt": null
    },
    {
      "id": "l-dom-1",
      "clientId": "c-ana",
      "itemId": "w-dom-1",
      "workId": "w-dom",
      "borrowedAt": "2026-12-05T00:27:25.962Z",
      "returnedAt": null
    }
  ],
  "reservations": [
    {
      "id": "r-dom",
      "clientId": "c-marina",
      "workId": "w-dom",
      "status": "active",
      "createdAt": "2026-12-09T00:27:25.962Z",
      "closedAt": null
    },
    {
      "id": "r-ciencia",
      "clientId": "c-rafael",
      "workId": "w-ciencia",
      "status": "active",
      "createdAt": "2026-12-09T00:27:25.962Z",
      "closedAt": null
    }
  ],
  "activity": [
    {
      "id": "a-l-memorias",
      "action": "createLoan",
      "message": "Beatriz Santos retirou Memórias Póstumas de Brás Cubas.",
      "createdAt": "2026-12-09T00:27:25.962Z"
    },
    {
      "id": "a-l-ciencia",
      "action": "createLoan",
      "message": "Pedro Oliveira retirou Ciência Hoje.",
      "createdAt": "2026-12-08T00:27:25.962Z"
    },
    {
      "id": "a-l-dom-2",
      "action": "createLoan",
      "message": "Lucas Almeida retirou Dom Casmurro.",
      "createdAt": "2026-12-07T00:27:25.962Z"
    },
    {
      "id": "a-l-dom-1",
      "action": "createLoan",
      "message": "Ana Carolina Silva retirou Dom Casmurro.",
      "createdAt": "2026-12-05T00:27:25.962Z"
    },
    {
      "id": "a-welcome",
      "action": "seed",
      "message": "Acervo de exemplo preparado para sua primeira visita.",
      "createdAt": "2026-11-23T00:27:25.962Z"
    }
  ],
  "demo": true
};
