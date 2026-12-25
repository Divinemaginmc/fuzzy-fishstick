"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerToolPkg = registerToolPkg;
const demo_ui_js_1 = __importDefault(require("./ui/demo.ui.js"));
const smoke_window_ui_js_1 = __importDefault(require("./ui/smoke_window.ui.js"));
const DEMO_WINDOW_ROUTE = "toolpkg:com.vexia.floating_window_demo:ui:smoke_window";
function registerToolPkg() {
    // Floating window content route: floatingWindows.open({ route }) points at the UiRoute registered here.
    ToolPkg.registerUiRoute({
        id: "smoke_window",
        route: DEMO_WINDOW_ROUTE,
        runtime: "compose_dsl",
        screen: smoke_window_ui_js_1.default,
        params: {},
        title: {
            en: "Floating Window Content",
        },
    });
    // Toolbox control page: the manual entry point for open/update/hide/show/list/close.
    ToolPkg.registerToolboxUiModule({
        id: "floating_window_demo",
        runtime: "compose_dsl",
        screen: demo_ui_js_1.default,
        params: {},
        title: {
            en: "Floating Window API Demo",
        },
    });
    return true;
}
