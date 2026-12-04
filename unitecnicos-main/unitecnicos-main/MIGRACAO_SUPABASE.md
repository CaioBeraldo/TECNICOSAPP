# Guia de Migração Total para Novo Supabase

Este guia detalha como exportar toda a estrutura (tabelas, políticas, funções) e dados do seu banco de dados atual para um novo projeto Supabase.

## Parte 1: Preparação do Ambiente Local

Você precisará da **Supabase CLI** instalada no seu computador para realizar a migração de forma segura e completa.

1.  **Instale a Supabase CLI:**
    *   No Windows (usando Scoop): `scoop bucket add supabase https://github.com/supabase/scoop-bucket.git; scoop install supabase`
    *   No macOS/Linux: `brew install supabase/tap/supabase`
2.  **Faça Login na CLI:**
    `supabase login`

---

## Parte 2: Exportando o Banco de Dados Original (Origem)

Como o projeto está no Lovable Cloud, a forma mais eficiente é baixar as migrações existentes e gerar um dump dos dados.

1.  **Vá para a pasta do seu projeto local.**
2.  **Baixe todas as migrações atuais:**
    *   Se você clonou o repositório, as pastas `supabase/migrations` já contêm a estrutura.
3.  **Exportar Dados e Estrutura Completa (SQL Dump):**
    Utilize o comando de dump para gerar um arquivo único com tudo:
    ```bash
    # Substitua [DB_URL] pela Connection String do banco de ORIGEM (encontrada nas configurações do projeto original)
    supabase db dump --db-url "[DB_URL]" -f estrutura_e_dados.sql
    ```
    *Dica: Você também pode usar `pg_dump` diretamente se tiver o PostgreSQL instalado.*

---

## Parte 3: Configurando o Novo Supabase (Destino)

No novo projeto Supabase, você precisará configurar as credenciais antes de importar os dados.

1.  **Acesse o Novo Projeto:** No dashboard do novo Supabase, vá em **Project Settings > Database** e pegue a **Connection String** (URI).
2.  **Verifique as extensões:** Certifique-se de que as extensões usadas no projeto original (ex: `uuid-ossp`, `pg_net`) estão ativadas no novo projeto.

---

## Parte 4: Importando para o Novo Projeto

1.  **Importar via CLI:**
    ```bash
    # Substitua [NOVA_DB_URL] pela Connection String do banco de DESTINO
    psql -h [HOST] -U postgres -d postgres -f estrutura_e_dados.sql
    ```
    *Nota: Se o arquivo for muito grande, você pode usar a interface de "SQL Editor" do novo Supabase, mas para bancos completos, a linha de comando é mais estável.*

---

## Parte 5: Ajustes Pós-Migração (Obrigatórios)

Após importar o SQL, você **deve** realizar estes ajustes no código do seu aplicativo:

1.  **Variáveis de Ambiente (.env):**
    Atualize as seguintes chaves no seu ambiente de produção/hospedagem:
    *   `VITE_SUPABASE_URL`: A URL do novo projeto.
    *   `VITE_SUPABASE_ANON_KEY`: A nova Anon Key do projeto destino.
2.  **Storage (Buckets):**
    A exportação do banco **não** move os arquivos físicos (imagens, PDFs). Você deve:
    *   Recriar os buckets manualmente (ou via SQL).
    *   Transferir os arquivos entre os buckets (pode ser feito via script ou manualmente se forem poucos).
3.  **Auth (Usuários):**
    Se você exportou a tabela `auth.users`, as senhas continuam válidas, mas as configurações de SMTP/Email no novo Supabase devem ser configuradas novamente.

---

## Check-list de Verificação
- [ ] O banco de dados de destino tem as mesmas tabelas?
- [ ] As políticas de RLS foram aplicadas corretamente?
- [ ] O `.env` aponta para a nova URL?
- [ ] Testou o login de um usuário existente?
