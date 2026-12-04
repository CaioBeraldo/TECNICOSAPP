# Guia de Exportação e Migração Total - Supabase

Este guia detalha como exportar toda a estrutura (schema), dados, usuários e políticas de RLS de um projeto Supabase e importá-los em um novo projeto.

## 1. Pré-requisitos
- **Supabase CLI** instalado na sua máquina.
- Acesso aos dois projetos (Origem e Destino).
- **Docker** rodando localmente (necessário para a CLI do Supabase).

## 2. Passo a Passo de Exportação (Origem)

Abra o terminal e execute os seguintes comandos para extrair tudo do banco atual:

### A. Exportar Estrutura (Schema)
Este comando gera o arquivo com a criação das tabelas, views, funções e RLS.
```bash
supabase db dump --project-ref <REF_PROJETO_ORIGEM> -f schema.sql
```

### B. Exportar Dados
Este comando extrai o conteúdo das tabelas (o que já está salvo).
```bash
supabase db dump --project-ref <REF_PROJETO_ORIGEM> --data-only -f data.sql
```

### C. Exportar Usuários e Auth
A parte de autenticação é separada. Use este comando para exportar os usuários:
```bash
supabase db dump --project-ref <REF_PROJETO_ORIGEM> --role auth -f auth.sql
```

## 3. Passo a Passo de Importação (Destino)

No seu novo projeto Supabase, você precisará da **Connection String** (disponível em Project Settings -> Database). Ela se parece com isso: `postgresql://postgres:[SENHA]@db.[REF].supabase.co:5432/postgres`

Execute os comandos na ordem:

### A. Importar Estrutura
```bash
psql -h db.[NOVA_REF].supabase.co -U postgres -d postgres -f schema.sql
```

### B. Importar Usuários
```bash
psql -h db.[NOVA_REF].supabase.co -U postgres -d postgres -f auth.sql
```

### C. Importar Dados
```bash
psql -h db.[NOVA_REF].supabase.co -U postgres -d postgres -f data.sql
```

## 4. Migração de Arquivos (Storage)

**IMPORTANTE:** O dump do banco de dados NÃO exporta os arquivos físicos (fotos, PDFs, manuais) que estão no Storage, apenas os links.
Para mover os arquivos:
1. Crie os mesmos Buckets no novo Supabase (ex: `manuals`, `boletins`).
2. Baixe os arquivos do projeto antigo e faça o upload no novo, mantendo a mesma estrutura de pastas.

## 5. Ajustes Finais no Código (Front-end)

Após migrar o banco, você **PRECISA** atualizar as credenciais no seu arquivo `.env` ou no local onde hospeda o front-end:

1. `VITE_SUPABASE_URL`: A nova URL do projeto de destino.
2. `VITE_SUPABASE_ANON_KEY`: A nova chave anônima do projeto de destino.

---
**Nota:** Se você encontrar erros de permissão durante a importação, certifique-se de que o usuário `postgres` no novo projeto tenha permissões de Superuser ou execute os GRANTs necessários que constam no início do arquivo `schema.sql`.
