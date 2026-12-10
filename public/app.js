async function carregarRestaurantes() {
    const resposta = await fetch('/api/restaurantes');
    const restaurantes = await resposta.json();

    const container = document.getElementById('restaurantes');

    container.innerHTML = restaurantes.map(restaurante => `
        <div class="card">

            <img src="${restaurante.imagem_url}" alt="${restaurante.nome}">

            <h3>${restaurante.nome}</h3>

            <p>${restaurante.descricao}</p>

        </div>
    `).join('');
}

async function carregarProdutos() {
    const resposta = await fetch('/api/produtos');
    const produtos = await resposta.json();

    const container = document.getElementById('produtos');

    container.innerHTML = produtos.map(produto => `
        <div class="card">

            <img src="${produto.imagem_url}" alt="${produto.nome}">

            <h3>${produto.nome}</h3>

            <p>${produto.descricao}</p>

            <p>${produto.restaurante}</p>

            <p>${produto.categoria}</p>

            <p class="preco">R$ ${produto.preco}</p>

        </div>
    `).join('');
}

carregarRestaurantes();
carregarProdutos();


const loginForm = document.getElementById('login-form');

loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = document.getElementById('email').value;
    const senha = document.getElementById('senha').value;
    const mensagem = document.getElementById('login-mensagem');

    try {
        const resposta = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: email,
                senha: senha
            })
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
            mensagem.textContent = dados.erro || 'Erro ao fazer login';
            return;
        }

        localStorage.setItem('token', dados.token);

        mensagem.textContent = `Bem-vindo, ${dados.usuario.nome}!`;

        loginForm.reset();

    } catch (erro) {
        mensagem.textContent = 'Erro ao conectar com o servidor';
    }
});


const token = localStorage.getItem('token');

if (token) {
    fetch('/api/perfil', {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(resposta => resposta.json())
    .then(usuario => {
        console.log('Usuário logado:', usuario);

        const usuarioLogado = document.getElementById('usuario-logado');

        usuarioLogado.textContent =
            `Usuário logado: ${usuario.nome} (${usuario.email})`;
    })
    .catch(erro => {
        console.error('Erro ao consultar perfil:', erro);
    });
}

const logoutButton = document.getElementById('logout-button');

logoutButton.addEventListener('click', () => {
    localStorage.removeItem('token');

    window.location.reload();
});

// Alternar entre login e cadastro
document.getElementById('mostrar-cadastro').addEventListener('click', () => {
    document.getElementById('area-login').hidden = true;
    document.getElementById('area-cadastro').hidden = false;
});

document.getElementById('voltar-login').addEventListener('click', () => {
    document.getElementById('area-cadastro').hidden = true;
    document.getElementById('area-login').hidden = false;
});

// Criar usuário no banco de dados
document.getElementById('cadastro-form').addEventListener('submit', async (event) => {
    event.preventDefault();

    const nome = document.getElementById('cadastro-nome').value.trim();
    const email = document.getElementById('cadastro-email').value.trim();
    const senha = document.getElementById('cadastro-senha').value;
    const confirmarSenha = document.getElementById('confirmar-senha').value;
    const mensagem = document.getElementById('cadastro-mensagem');

    if (senha !== confirmarSenha) {
        mensagem.textContent = 'As senhas não coincidem.';
        return;
    }

    try {
        const resposta = await fetch('/api/usuarios', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ nome, email, senha })
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
            mensagem.textContent = dados.erro || 'Erro ao criar conta.';
            return;
        }

        mensagem.textContent = 'Conta criada com sucesso! Agora você pode entrar.';
        document.getElementById('cadastro-form').reset();

    } catch (erro) {
        mensagem.textContent = 'Erro ao conectar com o servidor.';
    }
});
