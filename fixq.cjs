const fs = require('fs');
let c = fs.readFileSync('pages/audits/index.vue', 'utf8');
c = c.replace(
  "supabase.from('audits').select('*, auditor:auditor_id(full_name)').order('date', { ascending: false })",
  "supabase.from('audits').select('id, title, type, status, date, duration_days, lead_auditor, regulatory_std, scope, areas, notes').order('date', { ascending: false })"
);
fs.writeFileSync('pages/audits/index.vue', c, 'utf8');
console.log('Fixed. Changed: ' + c.includes("select('id, title"));
