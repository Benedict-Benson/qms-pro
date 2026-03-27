const fs = require('fs');
let q = fs.readFileSync('composables/useQms.ts', 'utf8');
const hasLab = q.includes('export const useLaboratory');
const hasTrain = q.includes('export const useTraining');
console.log('Has useLaboratory:', hasLab, '| Has useTraining:', hasTrain);
if (hasLab) {
  const s = q.indexOf('\n// ============ LABORATORY ============');
  const e = q.indexOf('\n// ============', s + 10);
  if (s !== -1 && e !== -1) { q = q.slice(0, s) + q.slice(e); console.log('Removed useLaboratory'); }
}
if (hasTrain) {
  const s = q.indexOf('\n// ============ TRAINING ============');
  const e = q.indexOf('\n// ============', s + 10);
  if (s !== -1 && e !== -1) q = q.slice(0, s) + q.slice(e);
  else { const s2 = q.indexOf('\n// ============ TRAINING ============'); if (s2 !== -1) q = q.slice(0, s2); }
  console.log('Removed useTraining');
}
fs.writeFileSync('composables/useQms.ts', q, 'utf8');
console.log('Done. Lines:', q.split('\n').length);
console.log('Still has Lab:', q.includes('export const useLaboratory'));
console.log('Still has Train:', q.includes('export const useTraining'));
