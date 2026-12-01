<script lang="ts">
  import { Detent } from '../src/lib'

  let { items, selectedStyle, accept }: { items: string[]; selectedStyle?: Record<string, string>; accept: (v: string) => boolean } = $props()
  let value = $state('C')
</script>

<Detent {items} label="Letters" {selectedStyle} bind:value={() => value, (v) => { if (accept(v as string)) value = v as string }} />
<output data-testid="kept">{value}</output>
