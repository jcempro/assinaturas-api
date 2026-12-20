/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import {defineConfig} from 'vitest/config'
export default defineConfig({test:{include:['testes/**/*.test.ts'],maxWorkers:2,testTimeout:12000}})
