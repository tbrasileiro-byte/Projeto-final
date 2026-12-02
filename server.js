require('dotenv').config();

const express = require('express');
const { Pool } = require('pg');
const { createClient } = require('redis');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const client = require('prom-client');
const registro = new client.Registry();

client.collectDefaultMetrics({ register: registro });

const requisicoes = new client.Counter({
    name: 'http_requests_total',
    help: 'Total de requisicoes HTTP recebidas',
    labelNames: ['method', 'route', 'status'],
    registers: [registro]
});

const duracaoRequisicoes = new client.Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duracao das requisicoes HTTP em segundos',
    labelNames: ['method', 'route', 'status'],
    buckets: [0.05, 0.1, 0.3, 0.5, 1, 2, 5],
    registers: [registro]
});

const app = express();
app.use(express.json());
app.use(express.static('public'));
app.use((req, res, next) => {
    if (req.path === '/metrics') {
        return next();
    }

    const inicio = process.hrtime.bigint();

    res.on('finish', () => {
        const rota = req.route?.path
            ? req.baseUrl + req.route.path
            : req.path;

        const rotaSegura = rota.replace(/\/\d+/g, '/:id');
        const status = String(res.statusCode);
        const labels = {
            method: req.method,
            route: rotaSegura,
            status
        };

        requisicoes.inc(labels);

        const duracao = Number(
            process.hrtime.bigint() - inicio
        ) / 1e9;

        duracaoRequisicoes.observe(labels, duracao);
    });

    next();
});

const PORT = 3000;

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD
});
const redisClient = createClient({
    socket: {
        host: process.env.REDIS_HOST,
        port: Number(process.env.REDIS_PORT || 6379)
    },
    password: process.env.REDIS_PASSWORD
});

redisClient.on('error', (erro) => {
    console.error('Erro no Redis:', erro.message);
});

redisClient.connect()
    .then(() => console.log('Redis conectado com sucesso'))
    .catch((erro) => console.error('Falha ao conectar ao Redis:', erro.message));

async function consultarComCache(chave, consulta) {
    if (redisClient.isReady) {
        try {
            const cache = await redisClient.get(chave);

            if (cache !== null) {
                console.log(`Cache encontrado: ${chave}`);
                return JSON.parse(cache);
            }
        } catch (erro) {
            console.error('Erro ao consultar cache:', erro.message);
        }
    }

    const dados = await consulta();

    if (redisClient.isReady) {
        try {
            await redisClient.setEx(chave, 60, JSON.stringify(dados));
            console.log(`Cache armazenado: ${chave}`);
        } catch (erro) {
            console.error('Erro ao armazenar cache:', erro.message);
        }
    }

    return dados;
}
function autenticarToken(req, res, next) {
    const autorizacao = req.headers['authorization'];

    if (!autorizacao) {
        return res.status(401).json({
            erro: 'Token não informado'
        });
    }

    const partes = autorizacao.split(' ');

    if (partes.length !== 2 || partes[0] !== 'Bearer') {
        return res.status(401).json({
            erro: 'Formato do token inválido'
        });
    }

    const token = partes[1];

    try {
        const usuario = jwt.verify(token, 'chave-secreta-rappi');

        req.usuario = usuario;

        next();
    } catch (erro) {
        return res.status(401).json({
            erro: 'Token inválido ou expirado'
        });
    }
}

app.get('/teste', async (req, res) => {
    try {
        const resultado = await pool.query('SELECT NOW()');

        res.json({
            mensagem: 'API funcionando!',
            banco: 'PostgreSQL conectado',
	    servidor: require('os').hostname(),
            horario: resultado.rows[0].now
        });
    } catch (erro) {
        console.error(erro);

        res.status(500).json({
            erro: 'Erro ao conectar ao PostgreSQL'
        });
    }
});

app.get('/api/restaurantes', async (req, res) => {
    try {
        const dados = await consultarComCache(
            'rappi:restaurantes',
            async () => {
                const resultado = await pool.query(`
                    SELECT
                        id,
                        nome,
                        descricao,
                        imagem_url
                    FROM restaurantes
                    ORDER BY id
                `);

                return resultado.rows;
            }
        );

        res.json(dados);
    } catch (erro) {
        console.error(erro);

        res.status(500).json({
            erro: 'Erro ao buscar restaurantes'
        });
    }
});


app.get('/api/produtos', async (req, res) => {
    try {
        const dados = await consultarComCache(
            'rappi:produtos',
            async () => {
                const resultado = await pool.query(`
                    SELECT
                        p.id,
                        p.nome,
                        p.descricao,
                        p.preco,
                        p.imagem_url,
                        p.disponivel,
                        r.nome AS restaurante,
                        c.nome AS categoria
                    FROM produtos p
                    JOIN restaurantes r
                        ON r.id = p.restaurante_id
                    LEFT JOIN categorias c
                        ON c.id = p.categoria_id
                    ORDER BY p.id
                `);

                return resultado.rows;
            }
        );

        res.json(dados);
    } catch (erro) {
        console.error(erro);

        res.status(500).json({
            erro: 'Erro ao buscar produtos'
        });
    }
});


app.post('/api/usuarios', async (req, res) => {
    try {
        const { nome, email, senha } = req.body;

        if (!nome || !email || !senha) {
            return res.status(400).json({
                erro: 'Nome, email e senha são obrigatórios'
            });
        }

        const senhaHash = await bcrypt.hash(senha, 10);

        const resultado = await pool.query(
            `
            INSERT INTO usuarios (nome, email, senha)
            VALUES ($1, $2, $3)
            RETURNING id, nome, email, criado_em
            `,
            [nome, email, senhaHash]
        );

        res.status(201).json(resultado.rows[0]);

    } catch (erro) {
        console.error(erro);

        if (erro.code === '23505') {
            return res.status(409).json({
                erro: 'Email já cadastrado'
            });
        }

        res.status(500).json({
            erro: 'Erro ao cadastrar usuário'
        });
    }
});
app.post('/api/login', async (req, res) => {
    try {
        const { email, senha } = req.body;

        if (!email || !senha) {
            return res.status(400).json({
                erro: 'Email e senha são obrigatórios'
            });
        }

        const resultado = await pool.query(
            `
            SELECT id, nome, email, senha
            FROM usuarios
            WHERE email = $1
            `,
            [email]
        );

        if (resultado.rows.length === 0) {
            return res.status(401).json({
                erro: 'Email ou senha inválidos'
            });
        }

        const usuario = resultado.rows[0];

        const senhaValida = await bcrypt.compare(
            senha,
            usuario.senha
        );

        if (!senhaValida) {
            return res.status(401).json({
                erro: 'Email ou senha inválidos'
            });
        }

        const token = jwt.sign(
            {
                id: usuario.id,
                email: usuario.email
            },
            'chave-secreta-rappi',
            {
                expiresIn: '2h'
            }
        );

        res.json({
            mensagem: 'Login realizado com sucesso',
            token: token,
            usuario: {
                id: usuario.id,
                nome: usuario.nome,
                email: usuario.email
            }
        });

    } catch (erro) {
        console.error(erro);
        res.status(500).json({
            erro: 'Erro ao realizar login'
        });
    }
});
app.get('/api/perfil', autenticarToken, async (req, res) => {
    try {
        const resultado = await pool.query(
            `
            SELECT id, nome, email, criado_em
            FROM usuarios
            WHERE id = $1
            `,
            [req.usuario.id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                erro: 'Usuário não encontrado'
            });
        }

        res.json(resultado.rows[0]);

    } catch (erro) {
        console.error(erro);

        res.status(500).json({
            erro: 'Erro ao buscar perfil'
        });
    }
});

app.get('/metrics', async (req, res) => {
    res.set('Content-Type', registro.contentType);
    res.end(await registro.metrics());
});

app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});
