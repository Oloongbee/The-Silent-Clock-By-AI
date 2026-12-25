import vue from "@vitejs/plugin-vue";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

const CSP = [
    "default-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "connect-src 'none'",
].join("; ");

/** 开发时热更新需要 WebSocket，所以只在生产构建注入。 */
function productionCsp(): Plugin {
    return {
        name: "production-csp",
        apply: "build",
        transformIndexHtml: () => [
            {
                tag: "meta",
                attrs: { "http-equiv": "Content-Security-Policy", content: CSP },
                injectTo: "head-prepend",
            },
        ],
    };
}

export default defineConfig({
    base: "./",
    plugins: [vue(), productionCsp()],
    test: { environment: "happy-dom", include: ["src/**/*.test.ts", "sim/**/*.test.ts"] },
});
