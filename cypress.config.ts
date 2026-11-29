import { defineConfig } from 'cypress'

export default defineConfig({
  e2e: { baseUrl: 'http://127.0.0.1:4173', supportFile: false },
  viewportWidth: 1360,
  viewportHeight: 850,
  video: false,
  allowCypressEnv: false,
})
