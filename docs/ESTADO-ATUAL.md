# 📍 Estado Atual — TP Flame

> **Leia este arquivo primeiro em qualquer conversa nova sobre o projeto.**
> Resumo do que existe hoje, o que foi decidido e o que falta.
>
> Última atualização: 12/12/2026.

---

## 1. O que é o projeto

PWA para a equipe de louvor gerenciar cifras, repertório e cultos, funcionando
100% offline no palco. Ver propósito completo e stack em [`CLAUDE.md`](../CLAUDE.md).

**Backend (desde 08/09/2026): Firebase — Firestore (banco) + Authentication
(login por Google ou e-mail/senha, obrigatório pra usar o app)**, não mais
Google Sheets/Apps Script. Ver seção 2 abaixo e o plano da Fase 4 pro
histórico completo dessa migração e o que ainda falta (allowlist da equipe,
restaurar `email_verified`).

Produção: **https://tp-flame-organization.vercel.app** (Vercel, deploy
automático a cada push em `main`, repositório público no GitHub).

## 2. Linha do tempo (resumo)

- **Até 08/2026:** Google Sheets + Apps Script. Código removido do repositório em 12/2026.
- **08/09/2026:** migração para Firebase (ver `PLANO-FASE4-MIGRACAO-FIREBASE.md`).
- **02/11/2026:** letra sucinta no palco, ordem dos cultos, feedbacks e aviso de novidades
  (`data/novidades.ts`: troque o `id` para avisar versão nova).
- **18/11/2026:** tom por culto (`RepertorioItem.Tom_Culto`, não duplicar versão), busca A–Z e
  tema claro/escuro (só tokens de `src/index.css`; nunca criar token chamado `base`, `sm`, `lg`).
- **12/12/2026:** rodada de correções:
  - Palco: botão voltar fecha o palco; música atual presa ao item, não à posição.
  - Offline: o build grava no `sw.js` a lista de arquivos; rede lenta abre pelo cache em 3 s.
  - Gravação recusada pela nuvem agora avisa na tela; `ErrorBoundary` no lugar de tela branca.
  - Status do culto: `Em Preparação`, `Confirmado`, `Concluído`, `Cancelado`
    (`normalizarStatus` lê os nomes antigos).
  - Tons de destino com bemol; acordes alinhados sobre a letra; histórico inclui o repertório.
  - Senha local do painel e código legado removidos; ícones PNG; zoom liberado.
  - Backup: `node scripts/backup-local.mjs [pasta]` (só leitura, gera um JSON).

## 3. Decisões explícitas do usuário (não reabrir sem perguntar)

- ~~**Google Sheets fica como backend.** Não é para migrar para outro banco.~~
  **Reaberto e revertido em 05/09/2026:** decisão agora é migrar pra
  Firebase (Firestore + Auth com Google) — ver item 1 do backlog. Motivo:
  volume de uso baixíssimo torna mais barato migrar direto pro destino
  final do que remendar o Apps Script duas vezes.
- **OAuth renewal adiado** (Fase 2 item 3) — de propósito, não esquecido.
  Fica sem efeito assim que a migração da Fase 4 substituir o caminho
  OAuth direto ao Sheets por completo.
- **PIN de perfil removido, não recriado** — era decorativo, nunca protegeu
  nada; se precisar de identidade real por integrante, é feature nova do
  zero (repensar do jeito certo), não reaproveitar aquele código.
- **Repositório GitHub é público** — necessário pro deploy automático
  funcionar no plano gratuito da Vercel (repo privado bloqueia autor sem
  assento pago). Decisão consciente do usuário.
- **Bun é o gerenciador de pacotes canônico** — `bun.lock` é versionado;
  `package-lock.json`/`pnpm-lock.yaml`/`yarn.lock` estão no `.gitignore` e
  nunca devem ser commitados.
- **Token secreto no endpoint — tentado e revertido em 04/09/2026.** Ver
  detalhe completo no item 1 do backlog logo abaixo. Resumo: quebrou a
  sincronização de todo mundo às vésperas de um ensaio porque a config
  (URL + token) fica em `localStorage`, por aparelho — não existe hoje um
  jeito de "empurrar" configuração pra todos os dispositivos da equipe de
  uma vez. **Qualquer solução de segurança futura só entra em produção se
  não exigir nenhuma configuração manual por aparelho.**

## 4. Backlog conhecido

1. **Alinhamento e Modo Palco no celular real:** conferir depois do próximo deploy.
2. **Dependências:** `bun audit` aponta `@grpc/grpc-js` (transitiva do Firebase, não vai para o
   navegador); some quando o Firebase atualizar.
3. **Pacote do Firebase (~785 KB):** é o maior arquivo do app; avaliar carregar menos módulos.
4. **Funcionalidades (pedem spec):** mensagem do setlist para WhatsApp, escala por culto,
   lixeira, status de ensaio por música.
5. **Cobertura de testes de componente:** a maior parte das telas ainda não tem teste.

## 5. Como validar

```bash
npm test
npm run lint
npm run build
curl -sI https://tp-flame-organization.vercel.app | head -5
```
