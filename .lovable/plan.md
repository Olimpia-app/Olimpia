## Visão geral

Esse pedido é grande e toca em quase toda a aplicação (dashboard, painel da escola, navegação mobile, nova área de Trilhas de Aprendizagem estilo Duolingo, menu de configurações por usuário, animações). Para entregar com qualidade e sem quebrar o que já existe, proponho dividir em **7 entregas sequenciais**, cada uma testável de forma independente. Você aprova esta divisão geral e eu começo pela Entrega 1; ao final de cada uma, mostro o resultado e seguimos para a próxima.

---

## Entrega 1 — Avisos no Dashboard (item 1 e 2)

**Banco de dados**
- Tabela `school_announcements` (já existe) — usar para avisos por escola, visíveis apenas a usuários vinculados.
- Nova tabela `daily_messages` para "Mensagem do dia" do admin:
  - campos: `title`, `body` (rich text), `image_url`, `link_url`, `olympiad_slug` (opcional), `category` (opcional), `starts_at`, `ends_at`, `auto_generated` (bool), `created_by`.
  - RLS: SELECT público (logados e anônimos); INSERT/UPDATE/DELETE só admin.

**Front-end**
- Novo `AnnouncementsCard` no dashboard: aparece só se houver avisos da escola do usuário.
- Novo `DailyMessageCard`: aparece para todos quando há mensagem ativa do admin.
- Job client-side leve: ao carregar dashboard, se houver olimpíada com prova amanhã e nenhum aviso para ela, cria automaticamente um `daily_messages` com `auto_generated=true` (admin pode editar/excluir como qualquer outro).
- Editor completo para admin em `/dashboard` (modal): seleção de olimpíada, área, texto, link, upload de imagem (bucket `daily-messages`).

---

## Entrega 2 — Painel da Escola melhorado (item 3)

- **Gráfico de áreas mais participadas** (recharts) baseado em `school_olympiad_participation` cruzado com categoria das olimpíadas.
- **Aba Alunos**: listar alunos vinculados (`profiles` com `school_id`), criar/editar/excluir, exibir username e permitir reset de senha (via edge function com `service_role`, pois cliente não tem acesso). Senha em texto claro **não é armazenável** — vou exibir só no momento da criação/reset (padrão de segurança); aviso isso na UI.
- **Aba Conquistas**: nova tabela `school_achievements` (olimpíada, aluno, tipo de medalha: ouro/prata/bronze/menção/mérito, ano). Listagem agrupada por olimpíada, contagem de participantes por olimpíada.

---

## Entrega 3 — Navegação mobile no rodapé (item 4)

- Em telas `< sm`, esconder o nav do `AppHeader` e renderizar uma `MobileBottomNav` fixa no rodapé com os mesmos itens.
- Adicionar `padding-bottom` global no mobile para não cobrir conteúdo.

---

## Entrega 4 — Trilhas de Aprendizagem (item 5) — entrega mais longa

**Estado inicial visível ao aluno:** card "Em breve" estilizado. Admin vê a interface completa.

**Banco**
- `learning_units` (área, série, ordem, título, descrição, ícone).
- `learning_activities` (unit_id, tipo, ordem, título, payload JSON com conteúdo/exercícios, xp_reward).
- `learning_exercises` (activity_id, kind: múltipla escolha, V/F, completar lacunas, relacionar colunas, ordenação, resposta curta, drag-and-drop, etc., payload JSON, solution JSON).
- `learning_progress` (user_id, activity_id, status, score, completed_at).
- `user_gamification` (user_id, xp, level, streak_days, last_active_at).

**Front-end (admin)**
- CRUD completo de unidades/atividades por série + área.
- Editor de exercícios com formulário específico por tipo.

**Front-end (aluno)**
- Mapa de trilha estilo Duolingo (nós conectados verticalmente, gating por ordem), bloqueado com mensagem "Em breve" por padrão. Feature flag `learning_paths_enabled` em `school_settings`/`user_preferences` para liberar gradualmente.

**Modos especiais e tipos avançados** (laboratório virtual, mapas, gráficos): estrutura de dados pronta, UIs implementadas em fases — entrego os tipos básicos primeiro (múltipla escolha, V/F, completar lacuna, ordenação, relacionar colunas, resposta curta, arrastar e soltar). Os demais ficam como "tipos planejados" no schema e implemento sob demanda.

**Gamificação**: XP, nível, streak, conquistas, barra de progresso por unidade. Ranking opcional fica para uma fase futura.

**Áreas e ícones**: adiciono símbolos novos para "Finanças/Economia/Negócios", "Tecnologia e Inovação", "Energia/Sustentabilidade", "Artes/Projetos Interdisciplinares" mantendo as cores existentes da família mais próxima.

---

## Entrega 5 — Menu de Configurações pessoais (item 6)

- Nova rota `/settings/preferences` acessível pelo avatar (separado do `/profile` e do `/settings` atuais).
- `user_preferences` (já existe): estender com `theme_overrides` (cores do site), `olympiad_color_overrides` (map slug→cor), `hidden_olympiads`, `custom_olympiads`.
- Para contas `escola`: as mesmas preferências podem ser definidas no escopo da escola e propagadas a usuários vinculados (linha em `school_settings`).
- Aplicar overrides em runtime via CSS variables e no `useVisibleOlympiads`.
- Extras: alternar densidade compacta, idioma de exibição de datas, ocultar valores de inscrição.

---

## Entrega 6 — Animações e polish (item 7)

- Transições de rota com framer-motion (`AnimatePresence` no root).
- Cards de olimpíada com fade/scale on-scroll (IntersectionObserver + classe `animate-fade-in`).
- Sheets/Drawers já têm animação shadcn — refinar timings.
- Hover do logo: glow na cor primária com `drop-shadow` e transição suave.

---

## Entrega 7 — Revisão de identidade visual (item 8)

Passe final garantindo tokens semânticos, espaçamentos, contraste em dark mode e responsividade em todas as novas telas.

---

## Detalhes técnicos

- Todas as novas tabelas seguem o padrão obrigatório: CREATE → GRANT → ENABLE RLS → POLICIES, com `service_role` incluso e `anon` apenas quando a leitura for pública (`daily_messages` ativos).
- Edge function `admin-user-management` para criar/resetar senha de alunos (usa `SUPABASE_SERVICE_ROLE_KEY`).
- Bucket `daily-messages` (já existe) e novo `learning-media` para imagens das trilhas — ambos privados com policy de leitura autenticada; signed URLs no client.
- Sem mudanças em `auth`, `storage`, `supabase/migrations` existentes.

---

## Confirmação

Posso começar pela **Entrega 1 (Avisos no Dashboard)** assim que você aprovar este plano. Se quiser reordenar ou cortar alguma entrega (ex.: pular ranking, adiar Trilhas), me diga antes de eu iniciar.