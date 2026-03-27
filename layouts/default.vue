<template>
  <div class="min-h-screen bg-slate-50 font-sans">
    <!-- Top Bar -->
    <AppTopbar />

    <!-- Sidebar + Content -->
    <div class="flex" style="padding-top: 56px;">
      <AppSidebar />

      <!-- Main Content Area -->
      <main
        class="flex-1 min-h-[calc(100vh-56px)] p-8 overflow-auto"
        style="margin-left: 220px;"
      >
        <slot />
      </main>
    </div>
  </div>
</template>
