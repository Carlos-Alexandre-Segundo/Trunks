# João Felipe Trunks

Site de atleta e professor de boxe, muay thai e MMA, migrado para **Next.js 16, React 19 e TypeScript**, com App Router.

## Executar

Requer **Node.js 24 ou superior** e npm.

```powershell
npm install
npm run dev
```

Abra http://127.0.0.1:3000.

A entrega local inclui `.env.local` com senha administrativa e chave de sessão geradas aleatoriamente. Consulte `ADMIN_PASSWORD` nesse arquivo para abrir os controles anteriores em **Gestão do site**, dentro do dashboard. Não compartilhe nem comite esse arquivo.

Em outra instalação, copie `.env.example` para `.env.local` e defina:

- `ADMIN_PASSWORD`: senha forte com pelo menos 16 caracteres.
- `SESSION_SECRET`: segredo aleatório com pelo menos 32 caracteres.
- `DATABASE_URL`: conexão com SQL Server, utilizada por Prisma e pela Gestão do site.

## Recursos

- Cartel e histórico profissional, filtros de resultados e links para YouTube.
- Formulário de interesse por modalidade, formato, plano e horário.
- Gestão de planos, valores, horários, solicitações e vídeos.
- Autenticação administrativa por cookie assinado, HttpOnly e SameSite.
- SQL Server para os cadastros e a Gestão do site. As tabelas `dbo.site_*` da gestão são criadas na primeira operação, sem alterar as tabelas de usuários e pagamentos.

O cadastro de planos e as solicitações começam vazios. Os dados hospedados anteriormente no Sites **não foram importados**; esse banco permanece separado. A hospedagem anterior continua com sua versão existente.

## Verificação e produção

```powershell
npm run typecheck
npm test
npm run build
npm start
```

O projeto usa o runtime Node.js e SQL Server via Prisma. Para publicar, use HTTPS e configure `DATABASE_URL`. Faça backup do SQL Server. A conta do banco precisa criar as tabelas `dbo.site_*` na primeira operação da Gestão do site.

## Organização

- `src/app`: página, layout, CSS e rotas de API do Next.js.
- `src/components`: componentes React de lutas, aulas e gestão.
- `src/lib`: tipos compartilhados e dados das lutas.
- `src/server`: autenticação, validação, banco e regras de negócio.
- `public/assets`: fotos e ilustração.
- `tests`: verificação do fluxo de API e dos controles de acesso.

As fontes e os créditos das imagens estão no próprio site. Planos, horários e preços precisam de cadastro real. Links diretos dos vídeos são cadastrados no painel; na ausência deles, o site abre uma busca no YouTube.

## Dashboard local do professor

O LOGIN leva a /login. A rota /dashboard exige sessão de uma conta ATIVA com perfil PROFESSOR ou ADMIN. Alunos, planos mensais, matrículas, mensalidades e recebimentos manuais são salvos no localStorage deste navegador, na chave trunks-professor-dashboard-v1. A matrícula emite a primeira mensalidade; as seguintes são emitidas manualmente. Pagamentos são registros integrais de valores já recebidos, sem gateway, assinatura ou cobrança real. O botão Exportar dados baixa um JSON para backup; a versão atual não tem importação pelo painel.

Os cadastros não são sincronizados entre dispositivos e podem ser perdidos ao limpar os dados do navegador. O painel começa vazio e não deve ser usado como controle financeiro definitivo. A gestão anterior dos planos publicados, solicitações e vídeos foi preservada na seção Gestão do site, com sua autenticação existente. O dashboard local não altera esse banco nem os controles de acesso da API de gestão anterior. A rota exige autenticação, mas os dados operacionais do painel continuam locais. Para múltiplas academias, ainda é necessário persistir esses cadastros no banco e implementar isolamento por academia.

## Formatação

O projeto usa Prettier e EditorConfig, com indentação de dois espaços, aspas simples e ponto e vírgula. Execute `npm run format` para formatar os arquivos ou `npm run format:check` para conferir o padrão sem alterar arquivos. Arquivos gerados, banco de dados, imagens e variáveis de ambiente ficam fora da formatação.

## Cadastro e primeiro acesso — SQL Server e Resend

O cadastro está disponível em `/cadastro` e no diálogo da seção Aulas. O `POST /api/register` valida nome, CPF, e-mail, telefone e consentimento e grava em `dbo.users` usando Prisma. O servidor fixa `role_name=ALUNO` e `user_status=INATIVO`; nenhum perfil ou senha vindo do cliente é aceito nessa etapa.

Depois de salvar o cadastro pendente, o servidor gera um código e o envia pelo Resend. O formulário passa para verificação e depois para criação e confirmação da senha. A conta só se torna ATIVA ao concluir essas etapas. Cadastros pendentes anteriores podem continuar por `/primeiro-acesso`, sem precisar se cadastrar novamente. Uma falha no envio preserva o cadastro pendente e permite tentar novamente depois do intervalo.

O código vale 10 minutos e uma tentativa; o reenvio exige intervalo mínimo de 30 segundos por cadastro, validado no SQL Server. A API devolve o tempo restante em `Retry-After`, e a interface exibe uma contagem regressiva com o botão desabilitado. `auth_code` armazena um resumo HMAC de seis caracteres, não o código em texto. A atualização condicional consome o código atomicamente mesmo em requisições simultâneas. A tentativa única evita precisar de outra tabela para controlar erros nesta estrutura. Senhas usam scrypt com salt aleatório. A verificação autoriza criar a senha por cookie HttpOnly assinado, com validade de dez minutos e vinculado ao marcador pendente do cadastro. Após ativar, esse comprovante não pode ser reutilizado.

O login está em `/login`. A sessão dura oito horas e é validada contra o perfil, status e versão da senha no SQL Server. Alunos vão para `/aluno`, com acesso somente aos seus próprios vínculos em `user_plans`; PROFESSOR e ADMIN vão para `/dashboard`. Essas contas precisam de senhas no mesmo formato scrypt; senhas em texto no banco não são aceitas. O cadastro público nunca cria professores ou administradores. Google e recuperação de senha de contas já ativadas não foram incluídos nesta etapa.

Configurar somente no servidor: `DATABASE_URL`, `SESSION_SECRET` (32 caracteres ou mais), `RESEND_API_KEY`, `RESEND_FROM` (remetente verificado no Resend) e `APP_ORIGIN` com a origem HTTPS exata da implantação. Os cookies são Secure em produção. Nenhuma dessas variáveis deve usar `NEXT_PUBLIC_`. O logout limpa a sessão da conta e também a sessão da gestão anterior.

Os testes de autenticação usam repositório em memória, relógio controlado e envio simulado. Não enviam mensagens reais, não alteram tabelas e não criam alunos no banco. Para testar manualmente, use seu próprio e-mail: cadastro → conferir entrega no Resend → verificar código → definir senha → acessar `/aluno` → sair → entrar novamente.

O cadastro não cria matrícula nem cobra valores. O dashboard operacional continua com dados do navegador, e a área do aluno não oferece pagamentos online ou alterações de plano nesta etapa. O diálogo público lê `id`, `name_plan`, `price` e `times_per_week` de `dbo.plans` via `/api/training-plans`; sem modalidade, formato ou horário no esquema atual, as opções são gerais e a confirmação fica com o professor. `user_plans` permite planos em grupo e particulares simultâneos com mensalidades próprias. Nenhuma mudança no esquema foi executada.

Os limites adicionais de requisições ainda são por processo (cadastro: 10/min; etapas de acesso: 20/min). Antes de escalar múltiplas instâncias em produção, usar um limitador compartilhado. O cooldown e consumo único do código já são persistidos e verificados no SQL Server.

## Dados de demonstração e acesso administrativo

Não há mais geração automática de alunos, planos ou valores fictícios no dashboard. Na abertura, registros antigos com IDs `demo-` são removidos do armazenamento local; cadastros próprios são preservados. Caso um registro próprio dependa de um exemplo, a limpeza é interrompida antes de sobrescrever os dados para permitir revisão dos vínculos.

O botão ADMIN no cabeçalho leva a `/dashboard`, que continua exigindo sessão e perfil autorizado no servidor. O cadastro público continua criando apenas ALUNO. Promover um administrador é uma operação controlada no banco, nunca uma opção do formulário ou um privilégio concedido pelo botão.

O teste de integração das rotas antigas requer `TEST_DATABASE_URL` apontando para um banco SQL Server vazio e exclusivo para testes. Sem essa variável, esse teste é ignorado; os demais testes continuam locais.

## Horários das aulas no SQL Server

A grade pública usa `dbo.class_schedules`, consultada por `GET /api/training-schedules`, sem horários fixos no frontend. Professores e administradores podem acessar **Dashboard → Horários** para cadastrar, editar, inativar ou reativar horários por modalidade, tipo de aula, dia, início, término e público. Somente os horários ativos aparecem no site; a grade é atualizada ao recarregar a página pública.

Na primeira instalação desta versão, execute a migração antes de iniciar o site:

```powershell
npx prisma db execute --file prisma/sql/20261212_class_schedules.sql --schema prisma/schema.prisma
npx prisma generate
```

A migração insere os 93 horários iniciais somente na criação da tabela. Reexecutá-la não substitui alterações feitas no painel. O término é obrigatório para aulas Personal. Um mesmo início não pode ser duplicado na mesma modalidade, tipo e dia; horários desativados podem ser reativados pelo formulário de edição.

## Solicitação de aula pelo WhatsApp

Após selecionar o horário, o visitante informa apenas nome e telefone. O botão **Solicitar pelo WhatsApp** abre uma mensagem para `+55 69 9346-7434`, com os dados de contato, a modalidade e o horário de interesse; o próprio visitante confirma o envio no WhatsApp. O destinatário público está em `src/lib/lesson-booking.ts`.

Esse pedido não cria uma conta nem uma matrícula no SQL Server. O cadastro de alunos continua disponível nas páginas de cadastro e no painel.
