<script setup lang="ts">
import {
  QrcodeStream,
  setZXingModuleOverrides,
  type DetectedBarcode,
} from 'vue-qrcode-reader'
import zxingWasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'

// Camera preview that reads a QR code. Client only, and loaded lazily: the
// reader (and, without a native BarcodeDetector, its WebAssembly decoder)
// only downloads when someone opens it.

// Serve the decoder from the app instead of a public CDN
setZXingModuleOverrides({
  locateFile: (path: string, prefix: string) =>
    path.endsWith('.wasm') ? zxingWasmUrl : prefix + path,
})
const emit = defineEmits<{
  code: [value: string]
  error: [message: string]
}>()

const starting = ref(true)

const onDetect = (codes: DetectedBarcode[]) => {
  const value = codes[0]?.rawValue
  if (value) emit('code', value)
}

const onError = (error: Error) => {
  starting.value = false
  emit(
    'error',
    error.name === 'NotAllowedError'
      ? "L'accès à la caméra a été refusé"
      : 'Caméra indisponible sur cet appareil'
  )
}
</script>

<template>
  <div
    class="relative aspect-square w-full overflow-hidden rounded-lg bg-elevated"
  >
    <QrcodeStream
      :formats="['qr_code']"
      @detect="onDetect"
      @error="onError"
      @camera-on="starting = false"
    />
    <div
      v-if="starting"
      class="absolute inset-0 flex items-center justify-center text-sm text-muted"
    >
      Ouverture de la caméra…
    </div>
    <div
      class="pointer-events-none absolute inset-[15%] rounded-xl border-2 border-white/80"
    />
  </div>
</template>
