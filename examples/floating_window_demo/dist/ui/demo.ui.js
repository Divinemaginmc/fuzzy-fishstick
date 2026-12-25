"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = Screen;
/**
 * Toolbox control page that drives the whole floating window lifecycle.
 * One button each for capabilities / open / update / hide / show / close / list,
 * with the last result shown at the bottom of the page.
 */
function Screen(ctx) {
    const { UI } = ctx;
    const colors = ctx.MaterialTheme.colorScheme;
    const [status, setStatus] = ctx.useState("status", "No action yet");
    const [sent, setSent] = ctx.useState("sentCount", 0);
    const report = (label) => (result) => {
        setStatus(`${label}: ${JSON.stringify(result)}`);
    };
    const fail = (label) => (error) => {
        setStatus(`${label} failed: ${error instanceof Error ? error.message : String(error)}`);
    };
    const windows = () => ToolPkg.ui.floatingWindows;
    const windowId = "demo_window";
    const windowRoute = "toolpkg:com.vexia.floating_window_demo:ui:smoke_window";
    const action = (label, run) => {
        run().then(report(label)).catch(fail(label));
    };
    return UI.Column({
        fillMaxSize: true,
        padding: 16,
        spacing: 8,
    }, [
        UI.Text({
            text: "Floating window API control",
            style: "titleLarge",
            color: colors.onSurface,
        }),
        UI.Button({
            text: "capabilities()",
            onClick: () => action("capabilities", () => windows().capabilities()),
        }),
        UI.Button({
            text: "open()",
            onClick: () => action("open", () => windows().open({
                id: windowId,
                route: windowRoute,
                state: { count: 0 },
                options: { width: 320, height: 240, draggable: true },
            })),
        }),
        UI.Button({
            text: "update() count +1",
            onClick: () => {
                const next = sent + 1;
                setSent(next);
                action("update", () => windows().update(windowId, { x: 80 }, { count: next }));
            },
        }),
        UI.Button({
            text: "hide()",
            onClick: () => action("hide", () => windows().hide(windowId)),
        }),
        UI.Button({
            text: "show()",
            onClick: () => action("show", () => windows().show(windowId)),
        }),
        UI.Button({
            text: "list()",
            onClick: () => action("list", () => windows().list()),
        }),
        UI.Button({
            text: "close()",
            onClick: () => action("close", () => windows().close(windowId)),
        }),
        UI.Text({
            text: `Result: ${status}`,
            style: "bodySmall",
            color: colors.onSurfaceVariant,
        }),
    ]);
}
