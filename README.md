# AnoteBem

O AnoteBem é um protótipo de agenda de compromissos para pequenos negócios. Ele permite criar uma conta com o nome do negócio, cadastrar clientes e serviços e organizar agendamentos em uma interface responsiva para computadores e smartphones.

> **Esta versão é apenas um protótipo local.** Os dados são armazenados no navegador, sem servidor ou banco de dados externo. Não utilize dados sensíveis nem senhas importantes.

## Requisitos

- Node.js `^20.19.0` ou `>=22.12.0` e npm.
- Navegador moderno com JavaScript, `localStorage` e Web Crypto habilitados.
- Contexto seguro para a API de criptografia: `localhost` ou HTTPS.

## Instalação e execução

No terminal, dentro da pasta que contém este README:

```sh
npm install
npm run dev
```

Abra no navegador o endereço informado pelo Vite, normalmente `http://localhost:5173`. Para encerrar o servidor, pressione `Ctrl+C` no terminal.

### Comandos de desenvolvimento

```sh
npm run lint               # verifica o código com ESLint
node --test src/phone.test.js src/appointmentDate.test.js  # executa os testes
npm run build              # gera a versão de produção em dist/
npm run preview            # serve localmente a versão gerada pelo build
```

Execute `npm run build` antes de `npm run preview`. A prévia é destinada à conferência local, não substitui uma hospedagem de produção.

## Como usar

### 1. Criar uma conta e entrar

1. Na tela inicial, selecione **Criar conta**.
2. Informe o nome do negócio, um e-mail válido e uma senha de pelo menos seis caracteres. Confirme a senha e selecione **Criar conta**.
3. Após o cadastro, a agenda do negócio será exibida. Em acessos posteriores, entre com o mesmo e-mail e senha no mesmo navegador e origem.

Cada conta possui um negócio e seus próprios cadastros. O mesmo e-mail não pode ser cadastrado duas vezes na mesma origem. Ao sair ou recarregar a página, será necessário entrar novamente; os dados cadastrados permanecem no armazenamento local.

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

As datas e horas usam o horário local do dispositivo. Novos agendamentos e alterações devem usar uma data e hora a partir do momento atual; para editar um agendamento passado, escolha um novo horário. O protótipo não impede agendamentos em horários coincidentes.

### Navegação em smartphones

Use o botão de menu no cabeçalho para abrir as opções **Novo Agendamento**, **Cadastro de Clientes** e **Cadastro de Serviços**. O menu fecha ao selecionar uma opção; a tecla `Esc` também o fecha quando usado com teclado.

## Exclusões e dados relacionados

- Excluir um **agendamento** remove apenas esse agendamento.
- Excluir um **cliente** também exclui seus agendamentos, mas mantém os serviços compartilhados do negócio.
- Excluir um **serviço** também exclui os agendamentos associados a ele.

A aplicação solicita confirmação antes de excluir. Essas operações não têm recurso de desfazer.

## Armazenamento, privacidade e limitações

- Contas, negócios, clientes, serviços e agendamentos ficam no `localStorage` do navegador, separados por origem (endereço e porta) e por dispositivo. Não há sincronização entre navegadores ou dispositivos.
- Limpar os dados do site, usar armazenamento temporário ou perder o perfil do navegador pode apagar os registros. Não há backup ou exportação pela aplicação.
- Não há recuperação de senha. Embora uma derivação da senha seja armazenada em vez da senha original, a autenticação local **não oferece proteção adequada para produção**: pessoas com acesso ao navegador podem ler ou alterar os dados.
- A aplicação não valida a existência do e-mail, não envia notificações e não oferece acesso compartilhado ou sincronização entre abas. Evite editar os mesmos dados em várias abas simultaneamente.
- Um banco de dados externo, autenticação real e migração de dados locais não estão implementados. Essas integrações exigirão configuração de acesso seguro e regras de isolamento dos dados por negócio.
