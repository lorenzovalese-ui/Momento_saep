CREATE TABLE usuarios(
    id serial primary key,
    nome varchar(255),
    email varchar(255) unique,
    senha varchar(255)
);

CREATE TABLE produtos(
    id serial primary key,
    nome_produto varchar(255),
    descricao_produto varchar(255),
    tamanho varchar(255),
    peso varchar(255),
    tipo_cabo varchar(255),
    cabeca varchar(255),
    revestimento_isolante varchar(255),
    ponta_imantada boolean,
    quantidade int,
    minimo_estoque int
);

CREATE TABLE movimentacoes(
    id serial primary key,
    produto_id int references produtos(id),
    usuario_id int references usuarios(id),
    tipo varchar(10),
    quantidade int,
    data_movimentacao timestamp default current_timestamp
);