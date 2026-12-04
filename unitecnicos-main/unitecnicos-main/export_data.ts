import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error("Missing environment variables VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const tables = [
  'audit_logs',
  'boletins',
  'drivers',
  'licenses',
  'manuals',
  'manufacturers',
  'print_tests',
  'printer_models',
  'profiles',
  'resets',
  'service_records',
  'user_presence',
  'user_roles',
  'user_stats'
];

async function exportData() {
  const allData: Record<string, any[]> = {};

  for (const table of tables) {
    console.log(`Exporting table: ${table}...`);
    const { data, error } = await supabase.from(table).select('*');
    if (error) {
      console.error(`Error exporting ${table}:`, error.message);
    } else {
      allData[table] = data || [];
      console.log(`Exported ${data?.length || 0} rows from ${table}.`);
    }
  }

  const outputPath = '/mnt/documents/supabase_full_data_v3.json';
  fs.writeFileSync(outputPath, JSON.stringify(allData, null, 2));
  console.log(`\nExport complete! File saved at: ${outputPath}`);
}

exportData().catch(console.error);
