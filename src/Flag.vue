<script setup>
import { Globe2 } from '@lucide/vue'
defineProps({ code: String })
const flags = import.meta.glob('../node_modules/flag-icons/flags/4x3/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
})
const url = (code) => flags['../node_modules/flag-icons/flags/4x3/' + code + '.svg']
</script>

<template>
  <img v-if="url(code)" class="flag" :src="url(code)" :alt="code.toUpperCase()" />
  <Globe2 v-else :size="22" />
</template>
