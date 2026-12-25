import demoScreen from "./ui/demo.ui.js";
import smokeWindowScreen from "./ui/smoke_window.ui.js";

const DEMO_WINDOW_ROUTE = "toolpkg:com.vexia.floating_window_demo:ui:smoke_window";

export function registerToolPkg(): boolean {
  // Floating window content route: floatingWindows.open({ route }) points at the UiRoute registered here.
  ToolPkg.registerUiRoute({
    id: "smoke_window",
    route: DEMO_WINDOW_ROUTE,
    runtime: "compose_dsl",
    screen: smokeWindowScreen,
    params: {},
    title: {
      en: "Floating Window Content",
    },
  });

  // Toolbox control page: the manual entry point for open/update/hide/show/list/close.
  ToolPkg.registerToolboxUiModule({
    id: "floating_window_demo",
    runtime: "compose_dsl",
    screen: demoScreen,
    params: {},
    title: {
      en: "Floating Window API Demo",
    },
  });

  return true;
}
