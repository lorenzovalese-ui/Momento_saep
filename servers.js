import Fastify  from 'fastify';
import { Pool } from 'pg';

const sql = new Pool ({
    user: "postgres",
    password: "senai",
    host: "localhost",
    port: 5432,
    database: "Momento_saep"
})

const servidor = Fastify()

servidor.get("/usuarios", async () => {
    const resposta = await sql.query('select * from usuarios')
    return resposta.rows
})

servidor.post('/usuarios', async (request,reply) => {
    const nome = request.body.nome;
    const email = request.body.email;
    const senha = request.body.senha;
    const resposta = await sql.query('INSERT INTO usuarios (nome, email, senha) VALUES ($1, $2,$3)',[nome,email,senha])
    return 'usuario Cadastrado'
})

servidor.post("/login", async (request, reply) => {
    const { nome, senha } = request.body;

    const resposta = await sql.query(
        'SELECT * FROM usuarios WHERE nome = $1 AND senha = $2',
        [nome, senha]
    );

    if (resposta.rows.length === 0) {
        return reply.status(401).send({
            mensagem: "nome ou senha incorretos"
        });
    }

    return {
        mensagem: "login realizado com sucesso",
        usuario: resposta.rows[0]
    };
});


servidor.get("/produtos", async (request) => {

    const { busca } = request.query;

    const resposta = await sql.query(
        `SELECT * FROM produtos
         WHERE nome_produto ILIKE $1
         ORDER BY nome_produto ASC`,
        [`%${busca || ""}%`]
    );

    return resposta.rows;
});


servidor.post("/produtos", async (request, reply) => {

    const {
        nome_produto,
        descricao_produto,
        tamanho,
        peso,
        tipo_cabo,
        cabeca,
        revestimento_isolante,
        ponta_imantada,
        quantidade,
        minimo_estoque
    } = request.body;

    const resposta = await sql.query(
        `INSERT INTO produtos
        (nome_produto, descricao_produto, tamanho, peso, tipo_cabo, cabeca, revestimento_isolante, ponta_imantada, quantidade, minimo_estoque)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *`,
        [
            nome_produto,
            descricao_produto,
            tamanho,
            peso,
            tipo_cabo,
            cabeca,
            revestimento_isolante,
            ponta_imantada,
            quantidade,
            minimo_estoque
        ]
    );

    return resposta.rows[0];
});

servidor.put("/produtos/:id", async (request, reply) => {
    const { id } = request.params;

    const {
        nome_produto,
        descricao_produto,
        tamanho,
        peso,
        tipo_cabo,
        cabeca,
        revestimento_isolante,
        ponta_imantada,
        quantidade,
        minimo_estoque
    } = request.body;

    const resposta = await sql.query(
        `UPDATE produtos
        SET nome_produto = $1,
            descricao_produto = $2,
            tamanho = $3,
            peso = $4,
            tipo_cabo = $5,
            cabeca = $6,
            revestimento_isolante = $7,
            ponta_imantada = $8,
            quantidade = $9,
            minimo_estoque = $10
        WHERE id = $11
        RETURNING *`,
        [
            nome_produto,
            descricao_produto,
            tamanho,
            peso,
            tipo_cabo,
            cabeca,
            revestimento_isolante,
            ponta_imantada,
            quantidade,
            minimo_estoque,
            id
        ]
    );

    reply.send(resposta.rows[0]);
});

servidor.delete("/produtos/:id", async (request, reply) => {

    const { id } = request.params;

    const resposta = await sql.query(
        `DELETE FROM produtos WHERE id = $1`,
        [id]
    );

    return reply.send({
        mensagem: "produto deletado com sucesso"
    });

});

servidor.post("/movimentacoes", async (request, reply) => {

    const {
        usuario_id,
        produto_id,
        tipo,
        quantidade
    } = request.body;

    const produto = await sql.query(
        "SELECT * FROM produtos WHERE id = $1",
        [produto_id]
    );

    if (produto.rows.length === 0) {
        return reply.status(404).send({
            mensagem: "Produto não encontrado"
        });
    }

    const estoqueAtual = produto.rows[0].quantidade;
    const estoqueMinimo = produto.rows[0].minimo_estoque;

    let novoEstoque;

    if (tipo === "entrada") {

        novoEstoque = estoqueAtual + quantidade;

    } else if (tipo === "saida") {

        if (quantidade > estoqueAtual) {
            return reply.status(400).send({
                mensagem: "Quantidade indisponível no estoque"
            });
        }

        novoEstoque = estoqueAtual - quantidade;

    } else {

        return reply.status(400).send({
            mensagem: "Tipo deve ser entrada ou saida"
        });
    }

    await sql.query(
        `UPDATE produtos
         SET quantidade = $1
         WHERE id = $2`,
        [novoEstoque, produto_id]
    );

    await sql.query(
        `INSERT INTO movimentacoes
        (usuario_id, produto_id, tipo, quantidade)
        VALUES ($1, $2, $3, $4)`,
        [usuario_id, produto_id, tipo, quantidade]
    );

    if (tipo === "saida" && novoEstoque <= estoqueMinimo) {
        return reply.send({
            mensagem: "Saída registrada com sucesso",
            alerta: "Estoque mínimo atingido!",
            estoque_atual: novoEstoque
        });
    }

    return reply.send({
        mensagem: "Movimentação registrada com sucesso",
        estoque_atual: novoEstoque
    });
});



servidor.listen({
    port: 3000
})