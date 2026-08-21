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

servidor

servidor.listen({
    port: 3000
})