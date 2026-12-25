"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = Screen;
/**
 * Floating window content page. The initial count comes from the window state passed
 * in open({ state: { count } }); after update(id, options, state) shallow-merges, the re-render shows here.
 */
function Screen(ctx) {
    const { UI } = ctx;
    const colors = ctx.MaterialTheme.colorScheme;
    const [count, setCount] = ctx.useState("count", 0);
    return UI.Column({
        fillMaxSize: true,
        padding: 12,
        spacing: 8,
    }, [
        UI.Text({
            text: "Floating window example",
            style: "titleMedium",
            color: colors.onSurface,
        }),
        UI.Text({
            text: `count = ${String(count)}`,
            style: "headlineSmall",
            color: colors.primary,
        }),
        UI.Button({
            text: "Increment inside the window +1",
            onClick: () => {
                setCount(count + 1);
            },
        }),
    ]);
}
