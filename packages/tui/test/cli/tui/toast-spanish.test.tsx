/** @jsxImportSource @opentui/solid */
import { afterEach, expect, test } from "bun:test"
import { testRender } from "@opentui/solid"
import { onMount } from "solid-js"
import { ConfigProvider } from "../../../src/config"
import { ThemeProvider } from "../../../src/context/theme"
import { Toast, ToastProvider, useToast, type ToastContext } from "../../../src/ui/toast"
import { emptyThemeSource } from "../../fixture/fixture"
import { createTuiResolvedConfig } from "../../fixture/tui-runtime"

// NC-029: a message the app wrote is shown in Spanish when the language is Spanish, and unchanged otherwise.

const saved = process.env.NAUTACODE_LANG
afterEach(() => {
  if (saved === undefined) delete process.env.NAUTACODE_LANG
  else process.env.NAUTACODE_LANG = saved
})

async function frameAfter(language: string, message: string) {
  process.env.NAUTACODE_LANG = language
  let toast!: ToastContext
  function Capture() {
    const value = useToast()
    onMount(() => (toast = value))
    return null
  }
  const app = await testRender(
    () => (
      <ConfigProvider config={createTuiResolvedConfig()}>
        <ThemeProvider mode="dark" source={emptyThemeSource}>
          <ToastProvider>
            <Capture />
            <Toast />
          </ToastProvider>
        </ThemeProvider>
      </ConfigProvider>
    ),
    { width: 70, height: 8 },
  )
  try {
    await app.renderOnce()
    toast.show({ message, variant: "info", duration: 60_000 })
    await app.renderOnce()
    await app.renderOnce()
    return app.captureCharFrame()
  } finally {
    app.renderer.destroy()
  }
}

test("a toast is shown in Spanish when NAUTACODE_LANG is es", async () => {
  expect(await frameAfter("es", "Copied to clipboard")).toContain("Copiado al portapapeles")
})

test("a toast is unchanged in English, and text that is not a known phrase is never rewritten", async () => {
  expect(await frameAfter("en", "Copied to clipboard")).toContain("Copied to clipboard")
  expect(await frameAfter("es", "Edit config")).toContain("Edit config")
})
