# AnoteBem

O AnoteBem é um protótipo de agenda de compromissos para pequenos negócios. Ele permite criar uma conta com o nome do negócio, cadastrar clientes e serviços e organizar agendamentos em uma interface responsiva para computadores e smartphones.

Os dados são armazenados no Supabase e as contas utilizam Supabase Auth. Antes de usar com dados reais, configure e teste as políticas de segurança descritas abaixo.

## Requisitos

- Node.js `^20.19.0` ou `>=22.12.0` e npm.
- Navegador moderno com JavaScript habilitado e acesso ao Supabase.
- Projeto Supabase com as tabelas e relações descritas abaixo.

## Instalação e execução

No terminal, dentro da pasta que contém este README:

```sh
npm install
npm run dev
```

Configure `.env.local` na raiz antes de iniciar o Vite:

```env
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=SUA_CHAVE_PUBLICA
```

Informe preferencialmente a URL base do projeto. Se a URL terminar em `/rest/v1`, a aplicação remove esse sufixo ao inicializar o cliente. Use somente a chave pública (anon ou publishable), nunca `service_role` ou uma chave secreta. Reinicie o servidor após alterar as variáveis. A chave pública é incluída no código entregue ao navegador e não substitui as políticas de segurança do banco.

Abra no navegador o endereço informado pelo Vite, normalmente `http://localhost:5173`. Para encerrar o servidor, pressione `Ctrl+C` no terminal.

### Comandos de desenvolvimento

```sh
npm run lint               # verifica o código com ESLint
node --test src/phone.test.js src/appointmentDate.test.js src/database.test.js src/passwordRecovery.test.js  # executa os testes
npm run build              # gera a versão de produção em dist/
npm run preview            # serve localmente a versão gerada pelo build
```

Execute `npm run build` antes de `npm run preview`. A prévia é destinada à conferência local, não substitui uma hospedagem de produção.

## Como usar

### 1. Criar uma conta e entrar

1. Na tela inicial, selecione **Criar conta**.
2. Informe o nome do negócio, um e-mail válido e uma senha de pelo menos seis caracteres. Confirme a senha e selecione **Criar conta**.
3. Se a confirmação de e-mail estiver habilitada no Supabase, confirme a conta pelo link recebido e entre com seu e-mail e senha. Caso contrário, a agenda será exibida após o cadastro.

O negócio é criado no primeiro acesso autenticado usando o nome informado no cadastro. A aplicação atualmente suporta um negócio por conta; caso haja mais de um, exibe um erro em vez de selecionar um arbitrariamente. A sessão pode permanecer ativa após recarregar a página, conforme o comportamento do Supabase Auth.

### Recuperar a senha

1. Na tela de entrada, selecione **Esqueceu sua senha?** e informe o e-mail da conta.
2. Abra o link recebido por e-mail e escolha uma nova senha com pelo menos seis caracteres. Confirme e salve a senha.
3. Após a confirmação, selecione **Acessar agenda**. Se o link tiver expirado ou já tiver sido usado, solicite outro.

No Supabase, em **Authentication → URL Configuration**, configure a Site URL de produção e permita a URL exata de retorno `https://SEU-DOMINIO/?recuperar-senha=1`; para testes locais, permita também `http://localhost:5173/?recuperar-senha=1` (ajuste domínio, caminho e porta conforme a instalação). O template de recuperação deve usar o link de confirmação do Supabase e respeitar o redirecionamento configurado. Configure o envio de e-mails do projeto para uso em produção e verifique a caixa de spam.

### 2. Cadastrar clientes

1. Acesse **Cadastro de Clientes**.
2. Informe o nome do cliente, com até 40 caracteres. Um aviso aparece quando o limite é atingido.
3. Opcionalmente, informe telefone e e-mail. Para o telefone, digite os 11 dígitos, incluindo o DDD; a máscara `(XX) XXXXX-XXXX` é aplicada automaticamente. Se informado, o telefone deve estar completo.
4. Selecione **Cadastrar cliente**.

Para consultar os clientes, selecione **Localizar clientes** e, se necessário, busque pelo nome. Use os ícones de lápis e lixeira para editar ou excluir um registro. Durante a edição, selecione **Salvar alterações** ou **Cancelar edição**.

### 3. Cadastrar serviços

1. Acesse **Cadastro de Serviços**.
2. Informe o nome do serviço, com até 40 caracteres, a duração em minutos inteiros maiores que zero e o preço em reais. O preço pode ser zero.
3. Selecione **Cadastrar serviço**.

Use **Localizar serviços** para buscar pelo nome e os ícones de lápis e lixeira para editar ou excluir. Os serviços pertencem ao negócio e podem ser usados em agendamentos de diferentes clientes.

### 4. Criar e gerenciar agendamentos

É necessário cadastrar pelo menos um cliente e um serviço antes de agendar.

1. Acesse **Novo Agendamento**.
2. Selecione o cliente e o serviço nas listas, exibidas em ordem alfabética.
3. Informe a data e a hora e selecione **Agendar**.

Os agendamentos aparecem na lista ao lado do formulário, em ordem de data e hora. Use o lápis para editar cliente, serviço ou horário; salve ou cancele a edição. Use a lixeira para excluir um agendamento e confirme a operação.

As datas e horas são informadas no horário local do dispositivo e armazenadas como instantes em `timestamptz`. Novos agendamentos e alterações devem usar uma data e hora a partir do momento atual; para editar um agendamento passado, escolha um novo horário. O protótipo não impede agendamentos em horários coincidentes.

### Navegação em smartphones

Use o botão de menu no cabeçalho para abrir as opções **Novo Agendamento**, **Cadastro de Clientes** e **Cadastro de Serviços**. O menu fecha ao selecionar uma opção; a tecla `Esc` também o fecha quando usado com teclado.

## Exclusões e dados relacionados

- Excluir um **agendamento** remove apenas esse agendamento.
- Excluir um **cliente** também exclui seus agendamentos, mas mantém os serviços compartilhados do negócio.
- Excluir um **serviço** também exclui os agendamentos associados a ele.

A aplicação solicita confirmação antes de excluir. Essas operações não têm recurso de desfazer.

As exclusões de agendamentos relacionados e do cliente ou serviço são requisições separadas, não uma transação. Se a segunda falhar, os agendamentos já excluídos não são restaurados; a aplicação informa essa situação.

## Banco de dados e segurança

As tabelas no schema `public` devem conter:

- `negocios`: `id`, `dono_id` (referência a `auth.users.id`), `nome`, `criado_em`.
- `clientes`: `id`, `negocio_id`, `nome`, `telefone`, `email`, `criado_em`.
- `servicos`: `id`, `negocio_id`, `nome`, `duracao_minutos`, `preco`, `criado_em`.
- `agendamentos`: `id`, `negocio_id`, `cliente_id`, `servico_id`, `data_hora`, `status`, `criado_em`.

Os IDs devem ter valores padrão gerados no banco, e as chaves estrangeiras devem corresponder às relações do esquema. O valor `agendado` deve ser aceito para o status. Os campos opcionais de cliente são gravados como `null` quando vazios.

**Obrigatório antes de disponibilizar a aplicação:** habilite Row Level Security nas quatro tabelas e configure privilégios e políticas para usuários autenticados. As políticas de `negocios` devem permitir somente registros com `dono_id = auth.uid()`. Para clientes, serviços e agendamentos, devem verificar que `negocio_id` pertence ao usuário em leitura, inserção, alteração e exclusão; para agendamentos, verifique também que o cliente e o serviço pertencem ao mesmo negócio. Revise políticas já existentes: políticas permissivas adicionais podem liberar acesso indevido. Teste com duas contas e acesso anônimo. A filtragem feita pela interface não é uma barreira de segurança.

Para evitar negócios duplicados em cadastros simultâneos, configure uma restrição única em `negocios.dono_id` após verificar os dados existentes. Contas já existentes no Auth sem negócio e sem o nome de negócio nos metadados não são provisionadas automaticamente.

Dados e contas da versão anterior permanecem no armazenamento local do navegador, mas não são migrados automaticamente e não são usados para autenticação no Supabase. Não há exportação nem atualização automática de alterações feitas em outras abas.
