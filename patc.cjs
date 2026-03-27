const fs = require('fs');
let c = fs.readFileSync('pages/capa/index.vue', 'utf8');
if (c.includes('sessionStorage')) { console.log('Already patched'); process.exit(0); }
c = c.replace(
  'onMounted(fetchAll)',
  `onMounted(async () => {
  await fetchAll()
  const srcId = sessionStorage.getItem('capa_filter_source_id')
  const srcName = sessionStorage.getItem('capa_filter_source_name')
  if (srcId) {
    search.value = srcName || srcId
    sessionStorage.removeItem('capa_filter_source_id')
    sessionStorage.removeItem('capa_filter_source_name')
  }
})`
);
fs.writeFileSync('pages/capa/index.vue', c, 'utf8');
console.log('CAPA page patched:', c.includes('sessionStorage'));
