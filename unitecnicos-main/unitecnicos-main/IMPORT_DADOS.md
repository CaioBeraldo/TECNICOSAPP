# Guia de Importação de Dados (Migração Supabase)

Para importar os dados exportados no arquivo `supabase_full_data_v3.json` para o seu novo Supabase dedicado, siga os passos abaixo:

## Opção 1: Via Script Automatizado (Recomendado)

Você pode usar o script `import_data.ts` abaixo no seu novo ambiente. Certifique-se de configurar as variáveis de ambiente `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` para apontarem para o **novo** projeto.

```typescript
import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';

const SUPABASE_URL = 'SEU_NOVO_URL';
const SUPABASE_SERVICE_KEY = 'SUA_SERVICE_ROLE_KEY'; // Necessária para ignorar RLS na importação

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
const data = JSON.parse(fs.readFileSync('supabase_full_data_v3.json', 'utf8'));

async function importData() {
  for (const table in data) {
    if (data[table].length > 0) {
      console.log(`Importando ${data[table].length} linhas para ${table}...`);
      const { error } = await supabase.from(table).insert(data[table]);
      if (error) console.error(`Erro em ${table}:`, error.message);
    }
  }
}

importData();
```

## Opção 2: SQL (Manual)

Se preferir importar via SQL no editor do Supabase:
1. Converta as tabelas do JSON para instruções `INSERT INTO`.
2. Lembre-se de desabilitar temporariamente as triggers ou RLS se houver conflitos de permissão.

## Observações Importantes:
- **Storage:** Arquivos físicos (PDFs, Imagens) devem ser movidos manualmente entre os buckets.
- **Auth:** O arquivo JSON contém metadados de perfis e roles, mas a criação dos usuários na tabela `auth.users` deve ser feita via CLI do Supabase ou importação de CSV na aba Authentication do dashboard.
- **Ordem:** Importe primeiro as tabelas base (ex: `profiles`, `manufacturers`) antes das tabelas que possuem chaves estrangeiras (ex: `service_records`, `manuals`).
