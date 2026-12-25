import { defineStore } from "pinia";
import { ref } from "vue";

/** 战斗画面叠在整局或练习场之上，由 battle store 决定是否显示。 */
export type Scene = "title" | "run" | "practice";

export const useSceneStore = defineStore("scene", () => {
    const current = ref<Scene>("title");
    const show = (scene: Scene): void => {
        current.value = scene;
    };
    return { current, show };
});
