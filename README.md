# Viva Fit — protótipo

Protótipo web responsivo (mobile-first) da plataforma de booking da Viva Fit, um estúdio de personal training em Porto Belo (SC). Construído como entrega do case study de Product Engineer da KIS.

A fonte da verdade visual é o arquivo [`viva_fit_design_system.md`](../viva_fit_design_system.md) na raiz do repositório.

## Stack

- React 19 + TypeScript + Vite 6
- React Router 7 (SPA)
- Zustand 5 (estado global) com middleware `persist` (localStorage)
- date-fns 4 (locale pt-BR)
- lucide-react (ícones)
- CSS puro com variáveis (sem Tailwind, sem CSS-in-JS)
- Fontes via Google Fonts (Fraunces + Inter)

Todo o estado vive em `localStorage` (chave `viva-fit-store`). Sem backend.

## Scripts

```bash
npm install      # instala dependências
npm run dev      # dev server em http://localhost:5173
npm run build    # type-check + build de produção em dist/
npm run preview  # serve o build localmente para validar
npm run lint     # ESLint
```

> **Node 18 é suportado** com `vite@6` + `react-router-dom@7`. Versões mais recentes da ferramenta `create-vite` (>= 7) exigem Node ≥ 20.

## Cenários de demonstração

A tela inicial (`/login`) tem três acessos rápidos. Após logar, o seletor no topo (canto direito) permite trocar para qualquer um dos 8 alunos / 2 trainers / 1 admin pré-cadastrados.

| Login | O que validar |
|-------|---------------|
| **Camila Ribeiro** (aluna · Plano Regular · 8 créditos) | Home com créditos, próximas Ter/Qui 7h com Jordana. Toque "Agendar sessão" → escolha um slot · "1 crédito será debitado" · confirme → toast "Sessão confirmada", créditos 8→7. Cancelar uma sessão futura → bottom sheet explica regra de janela. |
| **Beatriz Almeida** (aluna · Plano Leve · 2 créditos) | Caso de "low credits" + 1 sessão cascade-cancelled (Quarta 11h) — visível como "cancelada pela trainer" no histórico. |
| **Roberto Lima** (aluno · Plano Livre / ilimitado) | Hero "Acesso ilimitado" sem contagem de créditos. Booking não debita nada. |
| **Aline Pereira** (aluna · pendente pagamento) | Hero marrom "Aguardando pagamento" · CTA WhatsApp · `/aluno/agendar` bloqueia com card explicativo. |
| **Lucas Barbosa** (aluno · plano expirado) | Hero vermelho "Expirou há N dias" · CTA "Renovar plano". |
| **Tatiana Rocha** (aluna desativada) | Hero "Conta desativada". |
| **Jordana Moraes** (trainer) | `/trainer` Hoje com a sessão da Camila + lista de alunos com phone (`tel:`) e email (`mailto:`) clicáveis. `/trainer/mes` mostra calendário com counts por dia. `/trainer/disponibilidade` permite editar a agenda recorrente; criar bloqueio que conflite com sessões existentes abre confirmação de cascade. |
| **Henrique Schmidt** (trainer) | Mesmo layout da Jordana, com sábado disponível. |
| **Manuela Fonseca** (admin) | `/admin` painel com sessões do dia, alunos ativos, pagamentos pendentes, créditos expirados. CRUDs em `/admin/alunos`, `/admin/trainers`, `/admin/planos`, `/admin/configuracao`. Atribuir plano para Aline (pending) → ela vira active. Renovar plano da Camila → ciclo antigo fecha, novo abre com 12 créditos; créditos remanescentes vão pra `/admin/alunos/creditos-expirados`. |

### Reset dos dados de demonstração

`/admin/configuracao` → seção "Dados de demonstração" → botão **Restaurar dados de demonstração**. Apaga o `localStorage` e regenera o seed com datas relativas a hoje. Útil para limpar entre demos.

## Estrutura

```
src/
├── components/             # BookingCard, ToastHost, sheets, NotificationCenter etc
├── data/seed.ts            # gera 1 studio, 2 trainers, 4 planos, 8 alunos, ~25 bookings
├── hooks/useLocalStorage.ts
├── layout/                 # AppShell, BottomNav, RoleSwitcher, RoleGuard
├── lib/                    # selectors puros: slots, trainer, student, admin, availability
├── pages/                  # aluno/ trainer/ admin/ Login PlaceholderScreen
├── store/
│   ├── index.ts            # Zustand+persist com todas as actions
│   └── toast.ts            # store separado de toasts (não persiste)
├── styles/                 # tokens · base · components · app · globals
├── types/index.ts
├── App.tsx                 # rotas
└── main.tsx
```

## Deploy na Vercel

```bash
npm i -g vercel             # apenas uma vez
cd viva-fit
vercel                      # primeira vez: associa o projeto
vercel --prod               # publica em produção
```

Ou via Git: criar repositório, fazer push e importar pela dashboard da Vercel. O framework Vite é detectado automaticamente:
- Build command: `npm run build`
- Output directory: `dist`

`vercel.json` já contém a regra de rewrite para SPA — deep links funcionam.

## Limitações conscientes (escopo do protótipo)

- **Sem autenticação real.** Os 3 logins são fake; a memória do "usuário atual" vive em localStorage.
- **Sem backend.** Toda a leitura/escrita acontece no client. Sem sincronização entre dispositivos.
- **Sem testes automatizados.** O case study da KIS pediu explicitamente "throwaway code".
- **Sem upload de imagem real** para foto do trainer — usamos avatar com iniciais.
- **Sem multi-channel notifications** (email/SMS/push); apenas in-app + WhatsApp como link.
- **Não há integração de pagamento** — admin confirma offline (PIX, dinheiro, cartão, outro), conforme PRD §7.5.
- **Recurring bookings, waitlist, attendance tracking** ficam de fora (PRD §9 — fast-followers e conditional features).

## Acessibilidade & responsivo

- Mobile-first 320px+; layout centra automaticamente em viewports ≥768px.
- Touch targets ≥44×44 px (regra global em `base.css` com `@media (pointer: coarse)`).
- Contraste de texto principal sobre `--bg`/`--surface` segue WCAG AA.
- `aria-live` nos toasts; `aria-modal` nos bottom sheets; `aria-current` no bottom nav.
- Foco visível em todos os elementos interativos (regra global no `app.css`).
