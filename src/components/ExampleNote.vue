<script setup lang="ts">
/** The form opens on an example: this note says so, and 1 tap clears it. */
defineProps<{ note: string; clear: string }>()
const emit = defineEmits<{ clear: [] }>()
</script>

<template>
  <p class="example-note" role="status" data-testid="tool-example-note">
    <span class="hand">{{ note }}</span>
    <button type="button" class="lnk" data-testid="tool-example-clear" @click="emit('clear')">
      {{ clear }}
    </button>
  </p>
</template>
