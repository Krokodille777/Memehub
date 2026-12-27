import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// В CI файла .env нет: там переменные окружения задаёт сам конвейер
if (existsSync('../../.env')) process.loadEnvFile('../../.env');

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    testTimeout: 20_000, // хэширование паролей: на загруженной машине 5 секунд может не хватить
  },
  // Берём исходники @memehub/shared, чтобы перед тестами не нужна была сборка
  ssr: { resolve: { conditions: ['development', 'module', 'node'] } },
});
