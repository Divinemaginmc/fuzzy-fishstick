"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = Screen;
function buildWidgetModel() {
    const now = new Date();
    const hour = now.getHours();
    const minute = now.getMinutes().toString().padStart(2, "0");
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const weekday = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][now.getDay()];
    const greeting = hour < 6 ? "Late night" : hour < 12 ? "Good morning" : hour < 18 ? "Back after noon" : "Evening wrap-up";
    const progress = Math.max(8, Math.min(96, Math.round((hour / 24) * 100)));
    const focus = hour < 12 ? "Do the most important thing first" : hour < 18 ? "Keep the main line moving" : "Finish the loose ends and relax";
    return {
        dateText: `${weekday}, ${month}/${day}`,
        timeText: `${hour}:${minute}`,
        greeting,
        progress,
        focus,
    };
}
function Screen(ctx) {
    const { UI } = ctx;
    const colors = ctx.MaterialTheme.colorScheme;
    const model = buildWidgetModel();
    return UI.Column({
        fillMaxSize: true,
        padding: 12,
        spacing: 8,
    }, [
        UI.Text({
            text: model.dateText,
            style: "titleMedium",
            color: colors.onSurface,
        }),
        UI.Text({
            text: `${model.greeting} · ${model.timeText}`,
            style: "headlineSmall",
            color: colors.onSurface,
        }),
        UI.Text({
            text: model.focus,
            style: "bodySmall",
            color: colors.onSurfaceVariant,
        }),
        UI.LinearProgressIndicator({
            fillMaxWidth: true,
            progress: model.progress / 100,
        }),
        UI.Text({
            text: `Today ${model.progress}%`,
            style: "labelMedium",
            color: colors.primary,
        }),
        UI.Button({
            text: "Open today",
            fillMaxWidth: true,
            onClick: () => { },
        }),
    ]);
}
