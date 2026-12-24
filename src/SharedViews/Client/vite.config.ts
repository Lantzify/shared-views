import { defineConfig } from "vite";

export default defineConfig({
    build: {
        lib: {
            entry: "src/bundle.manifests.ts",
            formats: ["es"],
            fileName: "shared-views",
        },
        outDir: "../wwwroot",
        emptyOutDir: true,
        sourcemap: true,
        rollupOptions: {
            external: [/^@umbraco/],
        },
    },
    base: '/App_Plugins/uSupport/',
});
