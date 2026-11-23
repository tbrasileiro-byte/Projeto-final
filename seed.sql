-- Categorias
INSERT INTO categorias (nome)
VALUES
    ('Hambúrguer'),
    ('Pizza'),
    ('Bebidas'),
    ('Sobremesas');

-- Restaurantes
INSERT INTO restaurantes (nome, descricao, imagem_url)
VALUES
    (
        'Burger House',
        'Hambúrgueres artesanais',
        'https://images.unsplash.com/photo-1568901346375-23c9450c58cd'
    ),
    (
        'Pizza Paulista',
        'Pizzas tradicionais',
        'https://images.unsplash.com/photo-1574071318508-1cdbab80d002'
    ),
    (
        'Doce Sabor',
        'Sobremesas e doces',
        'https://images.unsplash.com/photo-1551024506-0bccd828d307'
    );

-- Produtos
INSERT INTO produtos
    (restaurante_id, categoria_id, nome, descricao, preco, imagem_url)
VALUES
    (
        1,
        1,
        'X-Bacon',
        'Hambúrguer com bacon e queijo',
        25.90,
        'https://images.unsplash.com/photo-1568901346375-23c9450c58cd'
    ),
    (
        1,
        1,
        'X-Salada',
        'Hambúrguer com salada e queijo',
        22.90,
        'https://images.unsplash.com/photo-1568901346375-23c9450c58cd'
    ),
    (
        2,
        2,
        'Pizza Calabresa',
        'Pizza de calabresa com queijo',
        45.00,
        'https://images.unsplash.com/photo-1574071318508-1cdbab80d002'
    ),
    (
        2,
        2,
        'Pizza Queijo',
        'Pizza quatro queijos',
        48.00,
        'https://images.unsplash.com/photo-1574071318508-1cdbab80d002'
    ),
    (
        3,
        4,
        'Brownie',
        'Brownie de chocolate',
        12.00,
        'https://images.unsplash.com/photo-1551024506-0bccd828d307'
    ),
    (
        3,
        3,
        'Refrigerante',
        'Refrigerante lata',
        6.00,
        'https://images.unsplash.com/photo-1629203849820-fdd70d49c38e'
    );

-- Usuário de teste
INSERT INTO usuarios
    (nome, email, senha)
VALUES
    (
        'Usuário Teste',
        'teste@rappi.local',
        '$2b$10$GKeLrVkr/IlNUFxWGNA.ZO0Ug3xHUiDOe7NZXYHN76qX4cW7xu86m'
    );
