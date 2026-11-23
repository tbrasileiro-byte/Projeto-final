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
