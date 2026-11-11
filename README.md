# João Felipe Trunks

Site de atleta e professor de boxe, muay thai e MMA, migrado para **Next.js 16, React 19 e TypeScript**, com App Router.

## Executar

Requer **Node.js 24 ou superior** e npm.

```powershell
npm install
npm run dev
```

Abra http://127.0.0.1:3000.

A entrega local inclui `.env.local` com senha administrativa e chave de sessão geradas aleatoriamente. Consulte `ADMIN_PASSWORD` nesse arquivo para entrar em **Área do professor**, no rodapé. Não compartilhe nem comite esse arquivo.

Em outra instalação, copie `.env.example` para `.env.local` e defina:

- `ADMIN_PASSWORD`: senha forte com pelo menos 16 caracteres.
- `SESSION_SECRET`: segredo aleatório com pelo menos 32 caracteres.
- `DATABASE_PATH`: caminho do SQLite; padrão `./data/trunks.sqlite`.

## Recursos

- Cartel e histórico profissional, filtros de resultados e links para YouTube.
- Formulário de interesse por modalidade, formato, plano e horário.
- Gestão de planos, valores, horários, solicitações e vídeos.
- Autenticação administrativa por cookie assinado, HttpOnly e SameSite.
- SQLite persistente, criado automaticamente na primeira operação de banco.

O cadastro de planos e as solicitações começam vazios. Os dados hospedados anteriormente no Sites **não foram importados**; esse banco permanece separado. A hospedagem anterior continua com sua versão existente.

## Verificação e produção

```powershell
npm run typecheck
npm test
npm run build
npm start
```

O projeto usa o runtime Node.js e `node:sqlite`. Para publicar, use HTTPS e um servidor Node com disco persistente para o arquivo SQLite; não é uma exportação estática nem uma implantação para runtimes Edge. Faça backup de `data/`.

## Organização

- `src/app`: página, layout, CSS e rotas de API do Next.js.
- `src/components`: componentes React de lutas, aulas e gestão.
- `src/lib`: tipos compartilhados e dados das lutas.
- `src/server`: autenticação, validação, banco e regras de negócio.
- `public/assets`: fotos e ilustração.
- `tests`: verificação do fluxo de API e dos controles de acesso.

As fontes e os créditos das imagens estão no próprio site. Planos, horários e preços precisam de cadastro real. Links diretos dos vídeos são cadastrados no painel; na ausência deles, o site abre uma busca no YouTube.
