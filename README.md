# GameHub 🎮 - Rede Social para Gamers (Full-Stack MVP)

GameHub é uma rede social completa, moderna e otimizada para entusiastas de eSports e jogos casuais. Os usuários podem compartilhar suas melhores jogadas, interagir em tempo real, criar/participar de comunidades dedicadas de seus jogos favoritos, atribuir cargos internos e gerenciar conversações diretas com outros jogadores.

---

## 🚀 Tecnologias Utilizadas

### Frontend
- **React + Vite** (Garantindo builds extremamente rápidos)
- **Tailwind CSS v4.0** (Estilização premium, responsiva e otimizada por padrão)
- **React Router DOM** (Roteamento robusto por baixo do AuthProvider)
- **Lucide React** (Ícones limpos, unificados e consistentes)
- **Socket.IO-Client** (Para escutar e emitir eventos de chat e notificações em tempo real)

### Backend
- **Node.js + Express** (Estrutura robusta de rotas REST)
- **Socket.IO** (Comunicação bidirecional contínua para alertas e DMs)
- **JWT (JSON Web Tokens)** (Autenticação robusta contendo refresh tokens automáticos via Axios Interceptors)
- **Multer** (Gestão segura de uploads de arquivos de mídia em `/uploads`)
- **Arquitetura de Repositórios** (Mantendo separação de responsabilidades limpa e extensível)
- **Banco de Dados Emulado em JSON** (Mimetiza o comportamento de `mysql2/promise` para desenvolvimento local imediato, sem dependências externas)

---

## 🛠️ Instalação e Execução Local

### 1. Pré-requisitos
Certifique-se de possuir o **Node.js** (v18+) instalado em sua máquina.

### 2. Configurar Variáveis de Ambiente
Duplique o arquivo `.env.example` para criar o seu `.env`:

```bash
cp .env.example .env
```

Abra o `.env` e preencha conforme necessário:
```env
PORT=3000
JWT_SECRET=suasenhasecretatokenacesso123
JWT_REFRESH_SECRET=suasenhasecretatokenrefresh123
```

### 3. Instalar Dependências
No diretório raiz do projeto, execute:
```bash
npm install
```

### 4. Executar em Desenvolvimento
Inicie o servidor de desenvolvimento full-stack:
```bash
npm run dev
```
A aplicação iniciará na porta **3000** (padrão obrigatório). Acesse `http://localhost:3000` em seu navegador.

### 5. Compilar para Produção (Build)
Para gerar os pacotes otimizados para produção:
```bash
npm run build
```
O build compilará o frontend estático e encapsulará o servidor Node em um único arquivo de distribuição (`dist/server.cjs`) utilizando `esbuild`.

Para iniciar em produção:
```bash
npm run start
```

---

## 🎮 Contas Seed Prontas para Teste

Ao iniciar o aplicativo, o banco de dados é populado automaticamente com **5 usuários, 3 comunidades e 15 posts**, além de likes e comentários prévios.

Na tela de login, há um **assistente de login rápido** onde você pode clicar em qualquer uma das contas a seguir para entrar instantaneamente com a senha padrão `123456`:

- 🎮 **@faker_fan** (faker@gamehub.com) — Fã de League of Legends
- ⚔️ **@cyber_geralt** (geralt@gamehub.com) — Entusiasta de RPGs
- 💎 **@pixel_lara** (lara@gamehub.com) — Jogadora de Indies
- 🔫 **@master_chief_br** (chief@gamehub.com) — Especialista em FPS/Halo

---

## 📂 Estrutura de Pastas do Monorepo

```
├── .env.example
├── README.md
├── index.html
├── metadata.json
├── package.json
├── schema.sql              # Schema DDL para futura migração em MySQL real
├── server.ts               # Ponto de entrada do servidor unificado (Express + Socket.IO + Vite)
├── server/
│   ├── db.ts               # Emulador de banco de dados baseado em JSON (database.json)
│   ├── repositories/       # Camada de persistência (Users, Posts, Communities, etc.)
│   ├── controllers/        # Controladores de endpoints REST
│   └── routes/             # Definição de rotas da API (/api/*)
└── src/
    ├── App.tsx             # Roteador principal e gerenciador de rotas protegidas
    ├── index.css           # Estilização global com design system gamer em Tailwind CSS
    ├── types.ts            # Definições compartilhadas de TypeScript para entidades
    ├── components/         # Componentes React reutilizáveis (Navbar, PostCard, CreatePost)
    └── pages/              # Telas da aplicação (Login, Feed, Profile, Chat, Communities, etc.)
```

---

## 📜 Migração para MySQL de Produção

O projeto acompanha o arquivo `schema.sql` pronto para produção. Para migrar do emulador JSON para uma instância real do MySQL:

1. Importe o `schema.sql` no seu banco de dados MySQL:
   ```bash
   mysql -u seu_usuario -p seu_banco < schema.sql
   ```
2. Substitua o emulador `/server/db.ts` por uma conexão real utilizando a biblioteca `mysql2/promise`:
   ```typescript
   import mysql from 'mysql2/promise';
   
   export const pool = mysql.createPool({
     host: process.env.DB_HOST,
     user: process.env.DB_USER,
     password: process.env.DB_PASSWORD,
     database: process.env.DB_NAME,
     waitForConnections: true,
     connectionLimit: 10
   });
   ```
3. A camada de repositório (`/server/repositories/`) é compatível com queries preparadas SQL puras, facilitando a migração imediata.
