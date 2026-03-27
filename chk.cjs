const fs = require('fs');
// Check for conflicts
const qms = fs.readFileSync('composables/useQms.ts', 'utf8');
console.log('useQms exports:', qms.match(/export const \w+/g));
console.log('');

// Check if these new files already exist
['useAIInsights.ts','useAutomation.ts','useCapa.ts','useTraceability.ts','useAuthRoles.ts'].forEach(f => {
  const exists = fs.existsSync('composables/' + f);
  console.log(f + ':', exists ? 'EXISTS' : 'NOT FOUND');
});
