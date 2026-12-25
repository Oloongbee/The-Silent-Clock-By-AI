import { createPinia } from "pinia";
import { createApp } from "vue";
import App from "./App.vue";
import { i18n } from "./locales";
import "./styles/base.scss";

createApp(App).use(createPinia()).use(i18n).mount("#app");
