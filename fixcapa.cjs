const fs = require('fs');
let c = fs.readFileSync('pages/equipment/index.vue', 'utf8');

// Fix: close the view modal when opening CAPA modal
c = c.replace(
  'function openCreateCapa() {\n  Object.assign(capaForm',
  'function openCreateCapa() {\n  showView.value = false\n  Object.assign(capaForm'
);

// Fix: reopen view after CAPA saved
c = c.replace(
  'showCreateCapa.value = false\n    await fetchEquipmentCapas(selected.value.id)\n    await fetchEquipment()',
  'showCreateCapa.value = false\n    await fetchEquipmentCapas(selected.value.id)\n    await fetchEquipment()\n    showView.value = true\n    viewTab.value = "capa"'
);

// Fix: reopen view on cancel
c = c.replace(
  '<button class="btn-outline" @click="showCreateCapa = false">Cancel</button>\n        <button class="btn-primary" :disabled="savingCapa" @click="handleCreateCapa">',
  '<button class="btn-outline" @click="showCreateCapa = false; showView = true">Cancel</button>\n        <button class="btn-primary" :disabled="savingCapa" @click="handleCreateCapa">'
);

fs.writeFileSync('pages/equipment/index.vue', c, 'utf8');
console.log('Fixed. Has showView=false in openCreateCapa:', c.includes('showView.value = false\n  Object.assign'));
