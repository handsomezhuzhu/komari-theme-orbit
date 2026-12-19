<script setup>
import { computed, ref, onMounted, onUnmounted, nextTick, useId, watch } from 'vue'
import { Check, ChevronDown, Globe2, Layers, Search, Clock3 } from '@lucide/vue'
import Flag from './Flag.vue'
const props = defineProps({ label: String, kind: String, options: Array, modelValue: [String, Number] })
const emit = defineEmits(['update:modelValue'])
const id = useId()
const root = ref(),
  button = ref(),
  list = ref(),
  search = ref(),
  open = ref(false),
  term = ref(''),
  active = ref(0)
const align = ref({})
const icon = computed(() => ({ region: Globe2, group: Layers, range: Clock3 })[props.kind])
const chosen = computed(() => props.options.find((o) => o.value === props.modelValue) || props.options[0])
const searchable = computed(() => props.kind !== 'range' && props.options.length > 7)
const filtered = computed(() =>
  props.options.filter((o) =>
    (o.name + ' ' + o.value).toLowerCase().includes(term.value.trim().toLowerCase()),
  ),
)
function position() {
  if (!open.value) return
  const b = button.value.getBoundingClientRect()
  const w = Math.min(innerWidth - 24, props.kind === 'range' ? 156 : props.kind === 'group' ? 216 : 256)
  const below = innerHeight - b.bottom - 18,
    above = b.top - 18
  const preferred = filtered.value.length * 37 + 18 + (searchable.value ? 42 : 0)
  const up = below < Math.min(225, preferred) && above > below
  align.value = {
    width: w + 'px',
    left: Math.max(12 - b.left, Math.min(b.width - w, innerWidth - b.left - w - 12)) + 'px',
    maxHeight: Math.min(364, Math.max(122, up ? above : below)) + 'px',
    [up ? 'bottom' : 'top']: 'calc(100% + 7px)',
  }
}
function scrollActive() {
  const el = list.value?.children[active.value]
  if (!el) return
  const top = el.offsetTop,
    bottom = top + el.offsetHeight
  if (top < list.value.scrollTop) list.value.scrollTop = top
  else if (bottom > list.value.scrollTop + list.value.clientHeight)
    list.value.scrollTop = bottom - list.value.clientHeight
}
async function show() {
  if (open.value) return
  term.value = ''
  open.value = true
  position()
  await nextTick()
  active.value = Math.max(0, filtered.value.indexOf(chosen.value))
  scrollActive()
  if (searchable.value && matchMedia('(pointer:fine)').matches) search.value?.focus({ preventScroll: true })
  else list.value?.focus({ preventScroll: true })
}
function hide(focus = false) {
  open.value = false
  if (focus) button.value?.focus({ preventScroll: true })
}
function choose(o) {
  if (!o) return
  emit('update:modelValue', o.value)
  hide(true)
}
function outside(e) {
  if (open.value && !root.value.contains(e.target)) hide()
}
function key(e) {
  if (e.isComposing) return
  if (!open.value) {
    if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault()
      show()
    }
    return
  }
  if (e.key === 'Escape') {
    e.preventDefault()
    hide(true)
    return
  }
  if (e.key === 'Enter' || (e.key === ' ' && e.target !== search.value)) {
    e.preventDefault()
    choose(filtered.value[active.value])
    return
  }
  const n = filtered.value.length
  if (!n) return
  if (e.key === 'ArrowDown') active.value = (active.value + 1) % n
  else if (e.key === 'ArrowUp') active.value = (active.value + n - 1) % n
  else if (e.key === 'Home') active.value = 0
  else if (e.key === 'End') active.value = n - 1
  else return
  e.preventDefault()
  scrollActive()
}
watch(term, () => {
  active.value = 0
  nextTick(scrollActive)
})
onMounted(() => {
  document.addEventListener('pointerdown', outside)
  document.addEventListener('focusin', outside)
  window.addEventListener('resize', position)
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', outside)
  document.removeEventListener('focusin', outside)
  window.removeEventListener('resize', position)
})
</script>

<template>
  <div class="picker" :class="[kind, { open }]" ref="root" @keydown.stop="key">
    <button
      ref="button"
      type="button"
      class="field trigger"
      :class="{ filtered: kind !== 'range' && modelValue !== '' }"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-controls="open ? id : undefined"
      :aria-label="label + ' · ' + chosen.name"
      @click="open ? hide() : show()"
    >
      <Flag v-if="kind === 'region' && modelValue" :code="modelValue" />
      <component v-else :is="icon" :size="15" />
      <span>{{ chosen.name }}</span>
      <ChevronDown class="arrow" :size="14" />
    </button>
    <section v-if="open" class="popover" :style="align">
      <label v-if="searchable" class="lookup"
        ><Search :size="15" />
        <input
          ref="search"
          v-model="term"
          :placeholder="kind === 'region' ? '搜索地区或代码' : '搜索分组'"
          :aria-label="'搜索' + label"
          role="combobox"
          aria-expanded="true"
          :aria-controls="id"
          :aria-activedescendant="filtered.length ? id + '-' + active : undefined"
        />
      </label>
      <div
        :id="id"
        class="options"
        ref="list"
        role="listbox"
        tabindex="-1"
        :aria-label="label"
        :aria-activedescendant="filtered.length ? id + '-' + active : undefined"
      >
        <div
          class="option"
          v-for="(o, i) in filtered"
          :id="id + '-' + i"
          :key="o.value"
          role="option"
          :aria-selected="modelValue === o.value"
          :class="{ active: i === active }"
          @pointermove="active = i"
          @click="choose(o)"
        >
          <Flag v-if="kind === 'region' && o.value" :code="o.value" />
          <component v-else-if="kind !== 'range'" :is="icon" :size="16" />
          <span class="name">{{ o.name }}</span>
          <span class="meta" v-if="o.count !== undefined">
            <template v-if="o.online !== undefined"
              ><i class="dot" :class="{ down: o.online === 0, partial: o.online !== o.count }"></i
              >{{ o.online }} / </template
            >{{ o.count }}
          </span>
          <Check :size="15" class="check" v-if="o.value === modelValue" /><span v-else class="spacer"></span>
        </div>
      </div>
      <div v-if="!filtered.length" class="no-match">无匹配结果</div>
    </section>
  </div>
</template>
<style scoped>
.picker {
  position: relative;
  font-size: 13px;
  flex: none;
}
.picker.open {
  z-index: 10;
}
.trigger {
  gap: 8px;
  max-width: 158px;
  white-space: nowrap;
  justify-content: space-between;
}
.trigger span,
.name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.trigger :deep(svg) {
  color: var(--muted);
}
.arrow {
  margin-left: 3px;
  transition: transform 0.16s;
}
.open .arrow {
  transform: rotate(180deg);
}
.trigger.filtered,
.open .trigger {
  border-color: var(--ink);
}
.trigger.filtered {
  box-shadow: inset 0 -2px var(--orange);
}
.popover {
  display: flex;
  flex-direction: column;
  position: absolute;
  z-index: 8;
  padding: 6px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--panel);
  color: var(--ink);
  box-shadow:
    0 12px 38px #10101021,
    0 2px 7px #1010100d;
  animation: show 0.12s ease-out;
}
@keyframes show {
  from {
    opacity: 0;
    transform: translateY(-3px);
  }
}
.lookup {
  display: flex;
  align-items: center;
  padding: 7px 9px 11px;
  gap: 9px;
  margin-bottom: 5px;
  border-bottom: 1px solid var(--border);
  color: var(--muted);
}
.lookup input {
  outline: none;
  width: 100%;
  min-width: 0;
  color: var(--ink);
}
.options {
  position: relative;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--border) transparent;
  outline: none;
}
.option {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 0 10px;
  border-radius: 7px;
  height: 37px;
  cursor: pointer;
}
.option.active {
  background: var(--faint);
}
.option[aria-selected='true'] {
  font-weight: 600;
}
.option:deep(.flag),
.trigger:deep(.flag) {
  width: 16px;
  height: 12px;
  border-radius: 2px;
}
.meta,
.name + .spacer,
.name + .check {
  margin-left: auto;
}
.meta {
  display: flex;
  align-items: center;
  gap: 6px;
  white-space: pre;
  flex: none;
  font: 11px var(--mono);
  color: var(--muted);
}
.dot {
  width: 5px;
  height: 5px;
}
.dot.partial {
  background: #e5a12f;
}
.dot.down {
  background: #ea6254;
}
.check {
  color: var(--orange);
  stroke-width: 2.5;
}
.spacer {
  flex: none;
  width: 15px;
}
.no-match {
  padding: 16px;
  text-align: center;
  color: var(--muted);
}
@media (max-width: 1000px) {
  .trigger {
    max-width: 124px;
  }
}
@media (max-width: 760px) {
  .picker.region {
    margin-left: auto;
  }
  .trigger {
    padding: 0 9px;
    gap: 6px;
    font-size: 12px;
    max-width: 36vw;
  }
  .picker.group .trigger {
    max-width: 32vw;
  }
  .group .trigger > svg:first-child {
    display: none;
  }
}
</style>
